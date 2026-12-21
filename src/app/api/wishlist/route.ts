import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";

// 찜한 상품 번호(최근 찜한 순서). 판매 보류된 상품은 보이지 않는다
export async function GET() {
  const r = await needUser(); if ("error" in r) return r.error;
  const rows = await r.sql`SELECT w.product_id FROM wishlist w JOIN products p ON p.id = w.product_id AND p.active WHERE w.user_id = ${r.me.id} ORDER BY w.created_at DESC`;
  return json({ ids: rows.map((x) => String(x.product_id)) });
}

export async function PUT(req: NextRequest) {
  const r = await needUser(); if ("error" in r) return r.error;
  const { productId, on } = await req.json().catch(() => ({}));
  const id = String(productId ?? "");
  if (!on) { await r.sql`DELETE FROM wishlist WHERE user_id = ${r.me.id} AND product_id = ${id}`; return json({ ok: true }); }
  // 찜한 때의 가격을 함께 적어 두고, 이보다 내려가면 알린다
  const rows = await r.sql`INSERT INTO wishlist (user_id, product_id, price) SELECT ${r.me.id}, id, price FROM products WHERE id = ${id} AND active
    ON CONFLICT (user_id, product_id) DO UPDATE SET product_id = EXCLUDED.product_id RETURNING product_id`;
  return rows[0] ? json({ ok: true }) : json({ error: "not_found" }, 404);
}
