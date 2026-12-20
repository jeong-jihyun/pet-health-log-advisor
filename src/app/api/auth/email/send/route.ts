import type { NextRequest } from "next/server";
import { db, hasDb } from "@/lib/db";
import { sha, sixDigits } from "@/lib/auth";
import { mailReady, sendCodeMail } from "@/lib/mail";
import { json } from "@/lib/http";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: NextRequest) {
  if (!hasDb() || !mailReady()) return json({ error: "not_ready" }, 503);
  const { email: raw } = await req.json().catch(() => ({}));
  const email = String(raw ?? "").trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 200) return json({ error: "invalid_email" }, 400);

  const sql = await db();
  const prev = await sql`SELECT sent_at FROM email_codes WHERE email = ${email} AND sent_at > now() - interval '60 seconds'`;
  if (prev[0]) return json({ error: "too_soon" }, 429);

  const code = sixDigits();
  await sql`INSERT INTO email_codes (email, code_hash, expires_at, attempts, sent_at)
    VALUES (${email}, ${sha(email + ":" + code)}, now() + interval '10 minutes', 0, now())
    ON CONFLICT (email) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at, attempts = 0, sent_at = now()`;
  try {
    await sendCodeMail(email, code);
  } catch (e) {
    console.error("mail_send", e);
    return json({ error: "mail_failed" }, 502);
  }
  return json({ ok: true });
}
