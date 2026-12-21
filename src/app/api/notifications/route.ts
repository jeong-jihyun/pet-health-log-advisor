import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";

export async function GET() {
  const r = await needUser(); if ("error" in r) return r.error;
  const rows = await r.sql`SELECT id, title, body, link, read_at, created_at FROM notifications WHERE user_id = ${r.me.id} ORDER BY created_at DESC LIMIT 100`;
  return json({
    unread: rows.filter((x) => !x.read_at).length,
    notifications: rows.map((x) => ({ id: String(x.id), title: String(x.title), body: String(x.body), link: String(x.link), read: !!x.read_at,
      createdAt: x.created_at instanceof Date ? x.created_at.toISOString() : String(x.created_at) })),
  });
}

// 모두 읽음
export async function POST() {
  const r = await needUser(); if ("error" in r) return r.error;
  await r.sql`UPDATE notifications SET read_at = now() WHERE user_id = ${r.me.id} AND read_at IS NULL`;
  return json({ ok: true });
}
