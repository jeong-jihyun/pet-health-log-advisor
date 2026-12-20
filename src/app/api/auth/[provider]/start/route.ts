import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, isProvider, providerReady } from "@/lib/oauth";
import { randomToken } from "@/lib/auth";
import { baseUrl } from "@/lib/http";

export async function GET(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  if (!isProvider(provider) || !providerReady(provider)) {
    return NextResponse.redirect(new URL("/login?error=not_ready", req.url));
  }
  const state = randomToken();
  const redirectUri = `${baseUrl(req)}/api/auth/${provider}/callback`;
  const res = NextResponse.redirect(authorizeUrl(provider, redirectUri, state));
  res.cookies.set("pn_oauth_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  const next = req.nextUrl.searchParams.get("next");
  if (next?.startsWith("/") && !next.startsWith("//")) {
    res.cookies.set("pn_next", next, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  }
  return res;
}
