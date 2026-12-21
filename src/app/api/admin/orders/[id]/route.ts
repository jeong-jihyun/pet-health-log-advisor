import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid } from "@/lib/pet-access";
import { needAdmin } from "@/lib/roles";
import { cancelPayment } from "@/lib/toss";
import { notifyUsers } from "@/lib/notify";
import { ORDER_STATUS, rowToOrder, type OrderItem, type OrderStatus } from "@/lib/shop";

type Ctx = { params: Promise<{ id: string }> };
const NEXT: Record<string, OrderStatus[]> = {
  paid: ["preparing", "cancelled"], preparing: ["shipping", "cancelled"], shipping: ["delivered"], delivered: [], cancelled: [], pending: ["cancelled"],
};

// 운영자: 결제 완료 → 준비 중 → 배송 중 → 배송 완료 (배송 전 취소 가능)
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const { id } = await ctx.params;
  const { status } = await req.json().catch(() => ({}));
  if (!isUuid(id)) return json({ error: "not_found" }, 404);
  const rows = await r.sql`SELECT * FROM orders WHERE id = ${id}`;
  const o = rows[0];
  if (!o) return json({ error: "not_found" }, 404);
  if (!NEXT[String(o.status)]?.includes(status)) return json({ error: "invalid", message: "지금 상태에서는 바꿀 수 없어요." }, 400);
  if (status === "cancelled" && o.payment_key) {
    const t = await cancelPayment(String(o.payment_key), "판매자 취소");
    if (!t.ok) return json({ error: "cancel_failed", message: String(t.data.message ?? "결제 취소에 실패했어요.") }, 400);
    for (const i of o.items as OrderItem[]) await r.sql`UPDATE products SET stock = stock + ${i.qty} WHERE id = ${i.productId}`;
  }
  const up = await r.sql`UPDATE orders SET status = ${status}, updated_at = now() WHERE id = ${id} RETURNING *`;
  await notifyUsers([String(o.user_id)], { title: `주문 상태: ${ORDER_STATUS[status as OrderStatus]}`, body: String(o.code), link: "/orders" });
  return json({ order: rowToOrder(up[0]) });
}
