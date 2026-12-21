import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";
import { orderNameOf, rowToOrder } from "@/lib/shop";

// 결제 화면용: 내 결제 대기 주문 한 건(새로고침해도 이어서 결제)
export async function GET(req: NextRequest) {
  const r = await needUser(); if ("error" in r) return r.error;
  const code = new URL(req.url).searchParams.get("code") ?? "";
  const rows = await r.sql`SELECT * FROM orders WHERE code = ${code} AND user_id = ${r.me.id}`;
  if (!rows[0]) return json({ error: "not_found", message: "주문을 찾지 못했어요." }, 404);
  if (rows[0].status !== "pending") return json({ error: "done", message: "이미 처리된 주문이에요. ‘내 주문’에서 확인해 주세요." }, 409);
  const order = rowToOrder(rows[0]);
  return json({ order, orderName: orderNameOf(order.items), customerKey: r.me.id });
}
