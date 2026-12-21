import { db } from "@/lib/db";
import { json } from "@/lib/http";
import { rowToProduct } from "@/lib/shop";
import { products, photoOf, SEED_LIST_PRICE } from "@/lib/products";

// 누구나: 판매 중인 상품 (DB 없으면 기본 상품)
export async function GET() {
  if (!process.env.DATABASE_URL) return json({ products: products.filter((p) => photoOf(p.id)).map((p) => ({ ...p, listPrice: SEED_LIST_PRICE[p.id] ?? null, imageUrl: photoOf(p.id), stock: 100, active: true })) });
  const sql = await db();
  const rows = await sql`SELECT p.*, COALESCE(s.sold, 0)::int AS sold FROM products p
    LEFT JOIN (SELECT i->>'productId' AS pid, sum((i->>'qty')::int) AS sold FROM orders o, jsonb_array_elements(o.items) i
      WHERE o.status IN ('paid', 'preparing', 'shipping', 'delivered') GROUP BY 1) s ON s.pid = p.id
    WHERE p.active ORDER BY p.sort ASC, p.created_at ASC`;
  return json({ products: rows.map(rowToProduct) });
}
