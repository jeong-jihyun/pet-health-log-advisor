import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needAdmin } from "@/lib/roles";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const rows = await r.sql`SELECT email, added_by, created_at FROM admins ORDER BY created_at ASC`;
  return json({ admins: rows.map((x) => ({ email: String(x.email), addedBy: String(x.added_by) })) });
}

export async function POST(req: NextRequest) {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const { email } = await req.json().catch(() => ({}));
  const e = String(email ?? "").trim().toLowerCase();
  if (!EMAIL.test(e)) return json({ error: "invalid", errors: { email: "메일 주소를 확인해 주세요." } }, 400);
  await r.sql`INSERT INTO admins (email, added_by) VALUES (${e}, ${r.me.email ?? ""}) ON CONFLICT (email) DO NOTHING`;
  return json({ ok: true }, 201);
}

export async function DELETE(req: NextRequest) {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const e = String(new URL(req.url).searchParams.get("email") ?? "").toLowerCase();
  const n = await r.sql`SELECT count(*)::int AS n FROM admins`;
  if (n[0].n <= 1) return json({ error: "last_admin", errors: { email: "운영자는 최소 1명 있어야 해요." } }, 400);
  await r.sql`DELETE FROM admins WHERE lower(email) = ${e}`;
  return json({ ok: true });
}
