import type { NextRequest } from "next/server";
import { db, hasDb } from "@/lib/db";
import { sha, startSession, upsertUser } from "@/lib/auth";
import { json } from "@/lib/http";

export async function POST(req: NextRequest) {
  if (!hasDb()) return json({ error: "not_ready" }, 503);
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const code = String(body.code ?? "").replace(/\D/g, "");
  if (!email || code.length !== 6) return json({ error: "invalid" }, 400);

  const sql = await db();
  const rows = await sql`SELECT code_hash, attempts, expires_at > now() AS alive FROM email_codes WHERE email = ${email}`;
  const row = rows[0];
  if (!row || !row.alive) return json({ error: "expired" }, 400);
  if (row.attempts >= 5) return json({ error: "too_many" }, 429);
  if (row.code_hash !== sha(email + ":" + code)) {
    await sql`UPDATE email_codes SET attempts = attempts + 1 WHERE email = ${email}`;
    return json({ error: "wrong", left: 4 - row.attempts }, 400);
  }
  await sql`DELETE FROM email_codes WHERE email = ${email}`;
  const userId = await upsertUser({ provider: "email", providerId: email, email, emailVerified: true, name: null, image: null });
  await startSession(userId);
  return json({ ok: true });
}
