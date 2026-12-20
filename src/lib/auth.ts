import { cookies } from "next/headers";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { db, hasDb } from "./db";

export const SESSION_COOKIE = "pn_session";
const YEAR = 365 * 24 * 60 * 60;

export type Me = { id: string; email: string | null; name: string | null; image: string | null };

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const randomToken = () => randomBytes(32).toString("base64url");
export const sixDigits = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** 로그인 유지(1년) — 세션 토큰은 해시로만 저장 */
export async function startSession(userId: string) {
  const sql = await db();
  const token = randomToken();
  await sql`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (${sha(token)}, ${userId}, now() + interval '365 days')`;
  const c = await cookies();
  c.set(SESSION_COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: YEAR });
}

export async function currentUser(): Promise<Me | null> {
  if (!hasDb()) return null;
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const sql = await db();
  const rows = await sql`SELECT u.id, u.email, u.name, u.image FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${sha(token)} AND s.expires_at > now()`;
  return (rows[0] as Me) ?? null;
}

export async function endSession() {
  const c = await cookies();
  const token = c.get(SESSION_COOKIE)?.value;
  if (token && hasDb()) {
    const sql = await db();
    await sql`DELETE FROM sessions WHERE token_hash = ${sha(token)}`;
  }
  c.delete(SESSION_COOKIE);
}

/** 소셜 계정·메일로 사용자 찾기/만들기. 확인된 같은 메일이면 한 사용자로 묶음 */
export async function upsertUser(opts: { provider: string; providerId: string; email: string | null; emailVerified: boolean; name: string | null; image: string | null }) {
  const sql = await db();
  const linked = await sql`SELECT user_id FROM accounts WHERE provider = ${opts.provider} AND provider_id = ${opts.providerId}`;
  if (linked[0]) {
    await sql`UPDATE users SET name = COALESCE(name, ${opts.name}), image = COALESCE(image, ${opts.image}) WHERE id = ${linked[0].user_id}`;
    return linked[0].user_id as string;
  }
  let userId: string | null = null;
  const email = opts.email?.trim().toLowerCase() || null;
  if (email && opts.emailVerified) {
    const u = await sql`SELECT id FROM users WHERE email = ${email}`;
    if (u[0]) userId = u[0].id as string;
  }
  if (!userId) {
    const u = await sql`INSERT INTO users (email, name, image) VALUES (${email && opts.emailVerified ? email : null}, ${opts.name}, ${opts.image}) RETURNING id`;
    userId = u[0].id as string;
  }
  await sql`INSERT INTO accounts (provider, provider_id, user_id) VALUES (${opts.provider}, ${opts.providerId}, ${userId}) ON CONFLICT DO NOTHING`;
  return userId;
}
