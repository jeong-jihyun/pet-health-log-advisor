import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needAdmin } from "@/lib/roles";
import { later, notifyWish, snapOf } from "@/lib/wish";
import { rowToProduct, validateProduct } from "@/lib/shop";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const { id } = await ctx.params;
  const cur = await r.sql`SELECT * FROM products WHERE id = ${id}`;
  if (!cur[0]) return json({ error: "not_found" }, 404);
  // 보낸 칸만 바꾼다(판매 중지 버튼처럼 한 칸만 보내도 됨)
  const v = validateProduct({ ...rowToProduct(cur[0]), ...(await req.json().catch(() => ({}))) });
  if (!v.ok) return json({ error: "invalid", errors: v.errors }, 400);
  const p = v.value;
  const rows = await r.sql`UPDATE products SET name = ${p.name}, descr = ${p.desc}, detail = ${p.detail}, spec = ${p.spec}, price = ${p.price}, list_price = ${p.listPrice},
    cat = ${p.cat}, for_who = ${p.for}, art = ${p.art}, tone = ${p.tone}, image_url = ${p.imageUrl}, stock = ${p.stock},
    active = ${p.active}, pick = ${p.pick}, is_new = ${p.isNew}, updated_at = now() WHERE id = ${id} RETURNING *`;
  if (!rows[0]) return json({ error: "not_found" }, 404);
  await later(() => notifyWish(snapOf(cur[0]), snapOf(rows[0])));
  return json({ product: rowToProduct(rows[0]) });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const { id } = await ctx.params;
  await r.sql`DELETE FROM cart_items WHERE product_id = ${id}`;
  await r.sql`DELETE FROM wishlist WHERE product_id = ${id}`;
  await r.sql`DELETE FROM comments WHERE product_id = ${id}`;
  const rows = await r.sql`DELETE FROM products WHERE id = ${id} RETURNING id`;
  return rows[0] ? json({ ok: true }) : json({ error: "not_found" }, 404);
}
