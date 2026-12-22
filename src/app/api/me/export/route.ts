import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";

// 내 기록 내려받기(JSON 파일)
export async function GET() {
  const r = await needUser(); if ("error" in r) return r.error;
  const id = r.me.id;
  const [pets, health, schedules, routines, photos, orders, wishlist, comments] = await Promise.all([
    r.sql`SELECT * FROM pets WHERE user_id = ${id}`, r.sql`SELECT * FROM health_entries WHERE user_id = ${id} ORDER BY date`,
    r.sql`SELECT * FROM schedules WHERE user_id = ${id} ORDER BY date`, r.sql`SELECT * FROM routines WHERE user_id = ${id}`,
    r.sql`SELECT * FROM pet_photos WHERE user_id = ${id}`, r.sql`SELECT code, status, items, total, created_at FROM orders WHERE user_id = ${id} AND status <> 'pending'`,
    r.sql`SELECT w.product_id, p.name, w.created_at FROM wishlist w LEFT JOIN products p ON p.id = w.product_id WHERE w.user_id = ${id}`,
    r.sql`SELECT product_id, body, secret, created_at FROM comments WHERE user_id = ${id} AND NOT deleted ORDER BY created_at`,
  ]);
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), user: r.me, pets, health, schedules, routines, photos, orders, wishlist, comments }, null, 2);
  const res = json({});
  return new Response(body, { headers: { ...Object.fromEntries(res.headers), "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="pawnote-${new Date().toISOString().slice(0, 10)}.json"` } });
}
