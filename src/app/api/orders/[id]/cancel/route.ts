import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid, needUser } from "@/lib/pet-access";
import { cancelPayment } from "@/lib/toss";
import { notifyAdmins } from "@/lib/notify";
import { cancellable, rowToOrder, type OrderItem, type OrderStatus } from "@/lib/shop";

type Ctx = { params: Promise<{ id: string }> };

// 고객 취소: 배송 시작 전까지. 결제된 주문은 토스 결제도 취소하고 재고를 되돌린다.
export async function POST(_req: NextRequest, ctx: Ctx) {
  const r = await needUser(); if ("error" in r) return r.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "not_found" }, 404);
  const rows = await r.sql`SELECT * FROM orders WHERE id = ${id} AND user_id = ${r.me.id}`;
  const o = rows[0];
  if (!o) return json({ error: "not_found" }, 404);
  if (!cancellable(o.status as OrderStatus)) return json({ error: "invalid", message: "배송이 시작된 주문은 취소할 수 없어요." }, 400);
  if (o.payment_key) {
    const t = await cancelPayment(String(o.payment_key), "고객 요청 취소");
    if (!t.ok) return json({ error: "cancel_failed", message: String(t.data.message ?? "결제 취소에 실패했어요.") }, 400);
    for (const i of o.items as OrderItem[]) await r.sql`UPDATE products SET stock = stock + ${i.qty} WHERE id = ${i.productId}`;
  }
  const up = await r.sql`UPDATE orders SET status = 'cancelled', updated_at = now() WHERE id = ${id} RETURNING *`;
  if (o.payment_key) await notifyAdmins({ title: "주문이 취소됐어요", body: String(o.code), link: "/admin?tab=orders" });
  return json({ order: rowToOrder(up[0]) });
}
