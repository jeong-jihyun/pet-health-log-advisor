// 상품(DB)·주문 공용 구조와 계산
import type { ArtKind, Product, ProductCat, ProductFor, Tone } from "./products";

export type ShopProduct = Product & { imageUrl: string | null; stock: number; active: boolean; sold?: number };
export type OrderStatus = "pending" | "paid" | "preparing" | "shipping" | "delivered" | "cancelled";
export type OrderItem = { productId: string; name: string; spec?: string; price: number; qty: number };
export type Order = {
  id: string; code: string; status: OrderStatus; items: OrderItem[]; subtotal: number; shippingFee: number; total: number;
  recipient: string; phone: string; postcode: string; address: string; memo: string; paymentMethod: string | null; createdAt: string; paidAt: string | null;
  userName?: string | null; userEmail?: string | null;
};

export const ORDER_STATUS: Record<OrderStatus, string> = {
  pending: "결제 대기", paid: "결제 완료", preparing: "상품 준비 중", shipping: "배송 중", delivered: "배송 완료", cancelled: "취소",
};
export const FREE_SHIPPING_FROM = 30000;
export const SHIPPING_FEE = 3000;
export const shippingFor = (subtotal: number) => (subtotal >= FREE_SHIPPING_FROM || subtotal === 0 ? 0 : SHIPPING_FEE);
/** 고객이 직접 취소할 수 있는 상태(배송 시작 전) */
export const cancellable = (s: OrderStatus) => s === "pending" || s === "paid" || s === "preparing";

export const rowToProduct = (r: Record<string, unknown>): ShopProduct => ({
  id: String(r.id), name: String(r.name), desc: String(r.descr ?? ""), detail: String(r.detail ?? ""), spec: String(r.spec ?? ""),
  price: Number(r.price), cat: r.cat as ProductCat, for: (r.for_who as ProductFor[]) ?? ["all"], art: r.art as ArtKind, tone: r.tone as Tone,
  pick: !!r.pick, isNew: !!r.is_new, imageUrl: (r.image_url as string) ?? null, stock: Number(r.stock), active: !!r.active,
  listPrice: r.list_price == null ? null : Number(r.list_price), ...(r.sold == null ? {} : { sold: Number(r.sold) }),
});

const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v ? String(v) : null);
export const rowToOrder = (r: Record<string, unknown>): Order => ({
  id: String(r.id), code: String(r.code), status: r.status as OrderStatus, items: r.items as OrderItem[],
  subtotal: Number(r.subtotal), shippingFee: Number(r.shipping_fee), total: Number(r.total),
  recipient: String(r.recipient), phone: String(r.phone), postcode: String(r.postcode ?? ""), address: String(r.address), memo: String(r.memo ?? ""),
  paymentMethod: (r.payment_method as string) ?? null, createdAt: iso(r.created_at) ?? "", paidAt: iso(r.paid_at),
  userName: (r.user_name as string) ?? null, userEmail: (r.user_email as string) ?? null,
});

export const orderNameOf = (items: OrderItem[]) => (items.length > 1 ? `${items[0].name} 외 ${items.length - 1}건` : items[0].name);

const CATS = ["food", "snack", "care", "goods", "toy"];
const FORS = ["dog", "cat", "rabbit", "all"];
const ARTS = ["bag", "can", "pouch", "bone", "stick", "jar", "bottle", "brush", "pad", "ball", "mouse", "rope", "wand", "bowl", "bed", "leash", "carrier", "scratcher", "hay", "clipper"];
const TONES = ["sage", "blue", "lav", "sand", "rose"];

export function validateProduct(raw: Record<string, unknown>) {
  const errors: Record<string, string> = {};
  const s = (k: string, n: number) => String(raw[k] ?? "").trim().slice(0, n);
  const name = s("name", 40); if (!name) errors.name = "상품 이름을 적어 주세요.";
  const price = Math.round(Number(raw.price)); if (!Number.isFinite(price) || price < 100 || price > 10_000_000) errors.price = "가격은 100원~1,000만 원으로 적어 주세요.";
  const lp = raw.listPrice === null || raw.listPrice === undefined || raw.listPrice === "" ? 0 : Math.round(Number(raw.listPrice));
  if (lp && (!Number.isFinite(lp) || lp <= price || lp > 10_000_000)) errors.listPrice = "할인 전 가격은 판매 가격보다 커야 해요. 할인이 없으면 비워 두세요.";
  const stock = Math.round(Number(raw.stock ?? 0)); if (!Number.isFinite(stock) || stock < 0 || stock > 100000) errors.stock = "재고는 0 이상으로 적어 주세요.";
  const cat = CATS.includes(String(raw.cat)) ? String(raw.cat) : ""; if (!cat) errors.cat = "분류를 골라 주세요.";
  const forWho = Array.isArray(raw.for) ? raw.for.map(String).filter((x) => FORS.includes(x)) : [];
  const imageUrl = typeof raw.imageUrl === "string" && (raw.imageUrl.includes(".blob.vercel-storage.com/") || /^\/products\/p\d+\.webp$/.test(raw.imageUrl)) ? raw.imageUrl : null;
  if (Object.keys(errors).length) return { ok: false as const, errors };
  return { ok: true as const, value: {
    name, desc: s("desc", 40), detail: s("detail", 600), spec: s("spec", 40), price, listPrice: lp || null, stock, cat,
    for: forWho.length ? forWho : ["all"], art: ARTS.includes(String(raw.art)) ? String(raw.art) : "bag",
    tone: TONES.includes(String(raw.tone)) ? String(raw.tone) : "sage", imageUrl,
    active: raw.active !== false && !!imageUrl, // 사진이 없으면 판매 보류
    pick: !!raw.pick, isNew: !!raw.isNew,
  } };
}
