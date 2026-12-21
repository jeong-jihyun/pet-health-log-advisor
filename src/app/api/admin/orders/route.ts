import { json } from "@/lib/http";
import { needAdmin } from "@/lib/roles";
import { rowToOrder } from "@/lib/shop";

export async function GET() {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const rows = await r.sql`SELECT o.*, u.name AS user_name, u.email AS user_email FROM orders o JOIN users u ON u.id = o.user_id
    WHERE o.status <> 'pending' ORDER BY o.created_at DESC LIMIT 300`;
  return json({ orders: rows.map(rowToOrder) });
}
