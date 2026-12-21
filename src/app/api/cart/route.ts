import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";

// 장바구니는 모의 기능: 실제 결제·주문 전송 없음
export async function GET() {
  const r = await needUser();
  if ("error" in r) return r.error;
  const rows = await r.sql`SELECT product_id, qty FROM cart_items WHERE user_id = ${r.me.id}`;
  return json({ items: rows.map((x) => ({ productId: String(x.product_id), qty: Number(x.qty) })) });
}

export async function PUT(req: NextRequest) {
  const r = await needUser();
  if ("error" in r) return r.error;
  const { productId, qty } = await req.json().catch(() => ({}));
  const n = Math.floor(Number(qty));
  const ex = await r.sql`SELECT stock, active FROM products WHERE id = ${String(productId)}`;
  if (!ex[0] || !Number.isFinite(n) || n < 0 || n > 99) return json({ error: "invalid" }, 400);
  if (n > 0 && (!ex[0].active || Number(ex[0].stock) < n)) return json({ error: "stock", message: "재고가 부족해요." }, 400);
  if (n === 0) await r.sql`DELETE FROM cart_items WHERE user_id = ${r.me.id} AND product_id = ${productId}`;
  else await r.sql`INSERT INTO cart_items (user_id, product_id, qty) VALUES (${r.me.id}, ${productId}, ${n})
    ON CONFLICT (user_id, product_id) DO UPDATE SET qty = ${n}`;
  return json({ ok: true });
}

// 모의 주문: 장바구니 비우기
export async function DELETE() {
  const r = await needUser();
  if ("error" in r) return r.error;
  await r.sql`DELETE FROM cart_items WHERE user_id = ${r.me.id}`;
  return json({ ok: true });
}
