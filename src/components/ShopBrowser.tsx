"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "./Icon";
import { PRODUCT_CATS, products, won, type Product } from "@/lib/demo";
import { send, useCart } from "@/lib/care-client";
import type { CartItem } from "@/lib/care";

const TONES = ["sage", "blue", "lav", "sand"] as const;

export default function ShopBrowser() {
  const initial = useSearchParams().get("cat") as Product["cat"] | null;
  const [cat, setCat] = useState<Product["cat"] | "all">(initial ?? "all");
  const [q, setQ] = useState("");
  const { items, setItems, isDemo } = useCart();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState("");
  const cart = items ?? [];
  const list = products.filter((p) => (cat === "all" || p.cat === cat) && (p.name + p.desc).includes(q.trim()));
  const count = cart.reduce((n, c) => n + c.qty, 0);
  const total = cart.reduce((n, c) => n + (products.find((p) => p.id === c.productId)?.price ?? 0) * c.qty, 0);

  async function setQty(productId: string, qty: number) {
    const prev = cart;
    const next: CartItem[] = qty <= 0 ? cart.filter((c) => c.productId !== productId)
      : cart.some((c) => c.productId === productId) ? cart.map((c) => (c.productId === productId ? { ...c, qty } : c)) : [...cart, { productId, qty }];
    setItems(next);
    await send("/api/cart", "PUT", { productId, qty }).catch(() => setItems(prev));
  }
  async function add(p: Product) {
    const cur = cart.find((c) => c.productId === p.id)?.qty ?? 0;
    await setQty(p.id, Math.min(99, cur + 1));
    setToast(`${p.name}을(를) 담았어요`); setTimeout(() => setToast(""), 1600);
  }
  async function order() {
    await send("/api/cart", "DELETE").catch(() => {});
    setItems([]); setDone(true);
  }

  return (
    <>
      <label className="search">
        <Icon name="search" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="상품을 검색해 보세요" aria-label="상품 검색" />
      </label>
      <div className="chips">
        <button type="button" className={`chip${cat === "all" ? " is-active" : ""}`} onClick={() => setCat("all")}>전체</button>
        {PRODUCT_CATS.map((c) => (
          <button key={c.id} type="button" className={`chip${cat === c.id ? " is-active" : ""}`} onClick={() => setCat(c.id)}>{c.label}</button>
        ))}
      </div>
      <div className="section-head">
        <h2>추천 아이템</h2>
        {isDemo ? <span className="muted">{list.length}개</span>
          : <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setDone(false); setOpen(true); }}><Icon name="bag" size={16} /> 장바구니 {count}</button>}
      </div>
      {list.length ? (
        <div className="shop-grid">
          {list.map((p, i) => (
            <div key={p.id} className="product-card">
              <div className={`product-card__photo pet-photo tone-${TONES[i % 4]}`} role="img" aria-label={`${p.name} 사진 자리`}><Icon name="bag" size={30} /></div>
              <b className="ellipsis">{p.name}</b>
              <small className="ellipsis">{p.desc}</small>
              <div className="price">{won(p.price)}</div>
              {isDemo
                ? <Link href="/login?next=/shop" className="btn btn--ghost btn--sm">담기</Link>
                : <button type="button" className="btn btn--ghost btn--sm" onClick={() => add(p)}>담기</button>}
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty">찾는 상품이 없어요. 다른 말로 검색해 보세요.</div>
      )}
      <div className="notice">
        <Icon name="info" size={16} />
        <span>상품과 가격은 예시이며 실제 판매·결제는 되지 않아요(모의 주문).</span>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
      {open && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="장바구니" onClick={() => setOpen(false)}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head"><h3>장바구니</h3><button type="button" className="icon-btn" onClick={() => setOpen(false)}>닫기</button></div>
            <div className="sheet__body">
              {done ? <div className="empty"><b>모의 주문이 완료됐어요.</b><br />실제 결제·배송은 되지 않아요.</div>
                : cart.length === 0 ? <div className="empty">담은 상품이 없어요.</div>
                : <div className="list">{cart.map((c) => {
                    const p = products.find((x) => x.id === c.productId);
                    if (!p) return null;
                    return (
                      <div key={c.productId} className="list-item">
                        <div className="grow"><b>{p.name}</b><div className="muted">{won(p.price)}</div></div>
                        <div className="qty">
                          <button type="button" aria-label="하나 빼기" onClick={() => setQty(p.id, c.qty - 1)}>−</button>
                          <span>{c.qty}</span>
                          <button type="button" aria-label="하나 더하기" onClick={() => setQty(p.id, Math.min(99, c.qty + 1))}>+</button>
                        </div>
                      </div>
                    );
                  })}</div>}
            </div>
            <div className="sheet__actions">
              {done || cart.length === 0
                ? <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>닫기</button>
                : <><div className="cart-total">합계 <b>{won(total)}</b></div><button type="button" className="btn btn--primary" onClick={order}>모의 주문하기</button></>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
