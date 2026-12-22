import { json } from "@/lib/http";
import { needAdmin } from "@/lib/roles";
import { shapeComments } from "@/lib/comments";

// 운영자: 모든 상품의 최근 댓글
export async function GET() {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const rows = await r.sql`WITH top AS (SELECT id FROM comments WHERE parent_id IS NULL ORDER BY created_at DESC LIMIT 200)
    SELECT c.*, u.name, p.name AS product_name, EXISTS (SELECT 1 FROM admins a WHERE lower(a.email) = lower(u.email)) AS is_admin
    FROM comments c JOIN users u ON u.id = c.user_id LEFT JOIN products p ON p.id = c.product_id
    WHERE c.id IN (SELECT id FROM top) OR c.parent_id IN (SELECT id FROM top) ORDER BY c.created_at DESC`;
  return json({ comments: shapeComments(rows, r.me.id, true) });
}
