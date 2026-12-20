import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode, isProvider } from "@/lib/oauth";
import { startSession, upsertUser } from "@/lib/auth";
import { baseUrl } from "@/lib/http";

export async function GET(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const fail = (code: string) => {
    const r = NextResponse.redirect(new URL(`/login?error=${code}`, req.url));
    r.cookies.delete("pn_oauth_state");
    return r;
  };
  if (!isProvider(provider)) return fail("unknown");
  if (sp.get("error")) return fail("cancelled");
  const state = sp.get("state");
  const code = sp.get("code");
  if (!state || !code || state !== req.cookies.get("pn_oauth_state")?.value) return fail("state");

  try {
    const profile = await exchangeCode(provider, code, `${baseUrl(req)}/api/auth/${provider}/callback`, state);
    const userId = await upsertUser({ provider, providerId: profile.id, email: profile.email, emailVerified: profile.emailVerified, name: profile.name, image: profile.image });
    await startSession(userId);
  } catch (e) {
    console.error("oauth_callback", provider, e);
    return fail("failed");
  }
  const next = req.cookies.get("pn_next")?.value;
  const res = NextResponse.redirect(new URL(next && next.startsWith("/") && !next.startsWith("//") ? next : "/", req.url));
  res.cookies.delete("pn_oauth_state");
  res.cookies.delete("pn_next");
  return res;
}
