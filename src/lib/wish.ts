// 찜한 상품 알림: 가격 인하 · 재입고 · 품절 임박
import { after } from "next/server";
import { db } from "./db";
import { notifyUsers } from "./notify";
import type { OrderItem } from "./shop";

type Snap = { id: string; name: string; price: number; stock: number; active: boolean };
type Row = Record<string, unknown>;
export const LOW_STOCK = 5;
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
export const snapOf = (r: Row): Snap => ({ id: String(r.id), name: String(r.name), price: Number(r.price), stock: Number(r.stock), active: !!r.active });

/** 응답을 먼저 보내고 뒤에서 알린다. 알림이 실패해도 결제·저장은 그대로 끝난다 */
export async function later(fn: () => Promise<void>) {
  const safe = () => fn().catch((e) => console.error("wish", e));
  try { after(safe); } catch { await safe(); } // 요청 밖(시험)에서는 바로 실행
}

/** 상품이 바뀌기 전·후를 비교해, 찜한 사람에게 알림 하나만 보낸다 */
export async function notifyWish(before: Snap, now: Snap, exceptUser?: string) {
  if (!now.active || now.stock <= 0) return;
  const wasOpen = before.active && before.stock > 0;
  const restock = !wasOpen;
  const low = wasOpen && before.stock > LOW_STOCK && now.stock <= LOW_STOCK;
  const sql = await db();
  const rows = await sql`SELECT w.user_id, w.price FROM wishlist w JOIN users u ON u.id = w.user_id
    WHERE w.product_id = ${now.id} AND u.notify_wish AND (${exceptUser ?? null}::uuid IS NULL OR w.user_id <> ${exceptUser ?? null}::uuid)`;
  const link = `/shop/p/${now.id}`;
  const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  for (const w of rows) {
    const uid = String(w.user_id), was = Number(w.price);
    // 찜한 때(또는 지난 알림 때)보다 내려간 경우만. 올렸다가 되돌린 가격은 할인으로 알리지 않는다
    const drop = now.price < was;
    if (restock) await notifyUsers([uid], { title: "찜한 상품이 다시 들어왔어요", body: `${now.name} · ${drop ? `${won(was)} → ` : ""}${won(now.price)}`, link, dedupe: `wish-in-${now.id}-${day}` });
    else if (drop) await notifyUsers([uid], { title: "찜한 상품 가격이 내려갔어요", body: `${now.name} · ${won(was)} → ${won(now.price)}`, link, dedupe: `wish-price-${now.id}-${now.price}` });
    else if (low) await notifyUsers([uid], { title: "찜한 상품이 얼마 남지 않았어요", body: `${now.name} · ${now.stock}개 남음`, link, dedupe: `wish-low-${now.id}-${day}` });
  }
  await sql`UPDATE wishlist SET price = ${now.price} WHERE product_id = ${now.id} AND price > ${now.price}`;
}

/** 주문(-1)·취소(+1)에 따라 재고를 바꾸고 찜 알림을 보낸다 */
export async function moveStock(items: OrderItem[], sign: 1 | -1, userId: string) {
  const sql = await db();
  const changed: [Snap, Snap][] = [];
  for (const i of items) {
    const rows = await sql`UPDATE products p SET stock = GREATEST(p.stock + ${sign * i.qty}::int, 0)
      FROM (SELECT id, stock FROM products WHERE id = ${i.productId} FOR UPDATE) o WHERE p.id = o.id RETURNING p.*, o.stock AS old_stock`;
    if (rows[0]) { const now = snapOf(rows[0]); changed.push([{ ...now, stock: Number(rows[0].old_stock) }, now]); }
  }
  await later(async () => { for (const [b, n] of changed) await notifyWish(b, n, userId); });
}
