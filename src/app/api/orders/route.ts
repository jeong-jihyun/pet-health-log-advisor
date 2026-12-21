import type { NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";
import { rowToOrder, shippingFor, type OrderItem } from "@/lib/shop";

export async function GET() {
  const r = await needUser(); if ("error" in r) return r.error;
  const rows = await r.sql`SELECT * FROM orders WHERE user_id = ${r.me.id} AND status <> 'pending' ORDER BY created_at DESC LIMIT 100`;
  return json({ orders: rows.map(rowToOrder) });
}

// 장바구니로 주문서를 만든다(결제 대기). 가격·재고는 서버에서 다시 계산한다.
export async function POST(req: NextRequest) {
  const r = await needUser(); if ("error" in r) return r.error;
  const b = await req.json().catch(() => ({}));
  const s = (k: string, n: number) => String(b[k] ?? "").trim().slice(0, n);
  const errors: Record<string, string> = {};
  const recipient = s("recipient", 20); if (!recipient) errors.recipient = "받는 분 이름을 적어 주세요.";
  const phone = s("phone", 20).replace(/[^0-9-]/g, ""); if (phone.replace(/-/g, "").length < 9) errors.phone = "연락처를 확인해 주세요.";
  const address = s("address", 120); if (address.length < 5) errors.address = "배송 주소를 적어 주세요.";
  if (Object.keys(errors).length) return json({ error: "invalid", errors }, 400);

  const cart = await r.sql`SELECT c.product_id, c.qty, p.name, p.price, p.stock, p.active FROM cart_items c
    JOIN products p ON p.id = c.product_id WHERE c.user_id = ${r.me.id}`;
  if (!cart.length) return json({ error: "invalid", errors: { form: "장바구니가 비어 있어요." } }, 400);
  const bad = cart.find((c) => !c.active || Number(c.stock) < Number(c.qty));
  if (bad) return json({ error: "invalid", errors: { form: `'${bad.name}'은(는) 재고가 부족하거나 판매가 멈췄어요. 수량을 줄이거나 빼 주세요.` } }, 400);
  const items: OrderItem[] = cart.map((c) => ({ productId: String(c.product_id), name: String(c.name), price: Number(c.price), qty: Number(c.qty) }));
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const fee = shippingFor(subtotal);
  // 토스 orderId 규칙: 6~64자, 영문·숫자·-_=
  const code = "PN" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + randomBytes(5).toString("hex");
  const rows = await r.sql`INSERT INTO orders (code, user_id, status, items, subtotal, shipping_fee, total, recipient, phone, address, memo)
    VALUES (${code}, ${r.me.id}, 'pending', ${JSON.stringify(items)}::jsonb, ${subtotal}, ${fee}, ${subtotal + fee}, ${recipient}, ${phone}, ${address}, ${s("memo", 100)}) RETURNING *`;
  const o = rowToOrder(rows[0]);
  const orderName = items.length > 1 ? `${items[0].name} 외 ${items.length - 1}건` : items[0].name;
  return json({ order: o, orderName, customerKey: r.me.id }, 201);
}
