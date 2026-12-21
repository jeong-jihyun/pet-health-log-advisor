import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";
import { confirmPayment } from "@/lib/toss";
import { notifyAdmins, notifyUsers } from "@/lib/notify";
import { rowToOrder, type OrderItem } from "@/lib/shop";

// 결제창에서 돌아온 뒤 서버에서 결제 승인 → 주문 확정, 재고 차감, 장바구니 비우기, 알림
export async function POST(req: NextRequest) {
  const r = await needUser(); if ("error" in r) return r.error;
  const { paymentKey, orderId, amount } = await req.json().catch(() => ({}));
  const rows = await r.sql`SELECT * FROM orders WHERE code = ${String(orderId)} AND user_id = ${r.me.id}`;
  const o = rows[0];
  if (!o) return json({ error: "not_found" }, 404);
  if (o.status !== "pending") return json({ order: rowToOrder(o) }); // 새로고침 등으로 다시 온 경우
  if (Number(amount) !== Number(o.total)) return json({ error: "amount_mismatch", message: "결제 금액이 주문 금액과 달라요." }, 400);
  const t = await confirmPayment(String(paymentKey), String(orderId), Number(o.total));
  if (!t.ok) return json({ error: "payment_failed", message: String(t.data.message ?? "결제 승인에 실패했어요.") }, 400);
  const up = await r.sql`UPDATE orders SET status = 'paid', payment_key = ${String(paymentKey)}, payment_method = ${String(t.data.method ?? "")},
    paid_at = now(), updated_at = now() WHERE id = ${o.id} AND status = 'pending' RETURNING *`;
  if (!up[0]) return json({ order: rowToOrder((await r.sql`SELECT * FROM orders WHERE id = ${o.id}`)[0]) });
  for (const i of o.items as OrderItem[]) await r.sql`UPDATE products SET stock = GREATEST(stock - ${i.qty}, 0) WHERE id = ${i.productId}`;
  await r.sql`DELETE FROM cart_items WHERE user_id = ${r.me.id}`;
  const order = rowToOrder(up[0]);
  await notifyUsers([r.me.id], { title: "주문이 접수됐어요", body: `${order.code} · ${order.total.toLocaleString("ko-KR")}원`, link: "/orders" });
  await notifyAdmins({ title: "새 주문이 들어왔어요", body: `${order.code} · ${order.recipient} · ${order.total.toLocaleString("ko-KR")}원`, link: "/admin?tab=orders" });
  return json({ order });
}
