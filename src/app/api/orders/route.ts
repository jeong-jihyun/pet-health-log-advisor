import type { NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";
import { formatPhone, validPhone } from "@/lib/format";
import { orderNameOf, rowToOrder, shippingFor, type OrderItem } from "@/lib/shop";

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
  const phone = formatPhone(s("phone", 20)); if (!validPhone(phone)) errors.phone = "전화번호 자릿수를 확인해 주세요. 예: 010-1234-5678";
  const postcode = s("postcode", 5), road = s("address", 120);
  if (!/^\d{5}$/.test(postcode) || road.length < 5) errors.address = "‘주소 검색’으로 배송 주소를 골라 주세요.";
  const address = [road, s("addressDetail", 60)].filter(Boolean).join(" ");
  if (Object.keys(errors).length) return json({ error: "invalid", errors }, 400);

  const cart = await r.sql`SELECT c.product_id, c.qty, p.name, p.spec, p.price, p.stock, p.active FROM cart_items c
    JOIN products p ON p.id = c.product_id WHERE c.user_id = ${r.me.id}`;
  if (!cart.length) return json({ error: "invalid", errors: { form: "장바구니가 비어 있어요." } }, 400);
  const bad = cart.find((c) => !c.active || Number(c.stock) < Number(c.qty));
  if (bad) return json({ error: "invalid", errors: { form: `'${bad.name}'은(는) 재고가 부족하거나 판매가 멈췄어요. 수량을 줄이거나 빼 주세요.` } }, 400);
  const items: OrderItem[] = cart.map((c) => ({ productId: String(c.product_id), name: String(c.name), spec: String(c.spec ?? ""), price: Number(c.price), qty: Number(c.qty) }));
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const fee = shippingFor(subtotal);
  // 토스 orderId 규칙: 6~64자, 영문·숫자·-_=
  const code = "PN" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + randomBytes(5).toString("hex");
  const rows = await r.sql`INSERT INTO orders (code, user_id, status, items, subtotal, shipping_fee, total, recipient, phone, postcode, address, memo)
    VALUES (${code}, ${r.me.id}, 'pending', ${JSON.stringify(items)}::jsonb, ${subtotal}, ${fee}, ${subtotal + fee}, ${recipient}, ${phone}, ${postcode}, ${address}, ${s("memo", 100)}) RETURNING *`;
  const o = rowToOrder(rows[0]);
  return json({ order: o, orderName: orderNameOf(items), customerKey: r.me.id }, 201);
}
