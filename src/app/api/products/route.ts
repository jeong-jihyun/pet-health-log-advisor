import { db } from "@/lib/db";
import { json } from "@/lib/http";
import { rowToProduct } from "@/lib/shop";
import { products } from "@/lib/products";

// 누구나: 판매 중인 상품 (DB 없으면 기본 상품)
export async function GET() {
  if (!process.env.DATABASE_URL) return json({ products: products.map((p) => ({ ...p, imageUrl: null, stock: 100, active: true })) });
  const sql = await db();
  const rows = await sql`SELECT * FROM products WHERE active ORDER BY sort ASC, created_at ASC`;
  return json({ products: rows.map(rowToProduct) });
}
