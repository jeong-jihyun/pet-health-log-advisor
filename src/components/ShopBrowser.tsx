"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "./Icon";
import ProductArt from "./ProductArt";
import { FOR_LABEL, PRODUCT_CATS, products, won, type Product, type ProductCat, type ProductFor } from "@/lib/products";
import { send, useCart } from "@/lib/care-client";
import type { CartItem } from "@/lib/care";

type Sort = "pick" | "low" | "high";
const FOR_FILTERS: (ProductFor | "any")[] = ["any", "dog", "cat", "rabbit"];

export default function ShopBrowser() {
  const initial = useSearchParams().get("cat") as ProductCat | null;
  const [cat, setCat] = useState<ProductCat | "all">(initial && PRODUCT_CATS.some((c) => c.id === initial) ? initial : "all");
  const [who, setWho] = useState<ProductFor | "any">("any");
  const [sort, setSort] = useState<Sort>("pick");
  const [q, setQ] = useState("");
  const { items, setItems, isDemo } = useCart();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<Product | null>(null);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState("");
  const cart = items ?? [];

  const list = useMemo(() => {
    const word = q.trim();
    const xs = products.filter((p) => (cat === "all" || p.cat === cat)
      && (who === "any" || p.for.includes(who) || p.for.includes("all"))
      && (!word || (p.name + p.desc + p.detail).includes(word)));
    if (sort === "low") return [...xs].sort((a, b) => a.price - b.price);
    if (sort === "high") return [...xs].sort((a, b) => b.price - a.price);
    return [...xs].sort((a, b) => Number(!!b.pick) - Number(!!a.pick));
  }, [cat, who, sort, q]);
  const count = cart.reduce((n, c) => n + c.qty, 0);
  const total = cart.reduce((n, c) => n + (products.find((p) => p.id === c.productId)?.price ?? 0) * c.qty, 0);
  const qtyOf = (id: string) => cart.find((c) => c.productId === id)?.qty ?? 0;

  async function setQty(productId: string, qty: number) {
    const prev = cart;
    const next: CartItem[] = qty <= 0 ? cart.filter((c) => c.productId !== productId)
      : cart.some((c) => c.productId === productId) ? cart.map((c) => (c.productId === productId ? { ...c, qty } : c)) : [...cart, { productId, qty }];
    setItems(next);
    await send("/api/cart", "PUT", { productId, qty }).catch(() => setItems(prev));
  }
  async function add(p: Product) {
    await setQty(p.id, Math.min(99, qtyOf(p.id) + 1));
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
      <div className="shop-filter">
        <div className="who-seg" role="group" aria-label="누구를 위한 상품">
          {FOR_FILTERS.map((f) => (
            <button key={f} type="button" className={`who-seg__btn${who === f ? " is-active" : ""}`} aria-pressed={who === f} onClick={() => setWho(f)}>
              {f === "any" ? "모두" : FOR_LABEL[f]}
            </button>
          ))}
        </div>
        <select className="input input--sm shop-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="정렬">
          <option value="pick">추천순</option>
          <option value="low">낮은 가격순</option>
          <option value="high">높은 가격순</option>
        </select>
      </div>
      <div className="section-head">
        <h2>상품 <span className="muted">{list.length}개</span></h2>
        {isDemo ? <Link href="/login?next=/shop" className="link">로그인하고 담기</Link>
          : <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setDone(false); setOpen(true); }}><Icon name="bag" size={16} /> 장바구니 {count}</button>}
      </div>
      {list.length ? (
        <div className="shop-grid">
          {list.map((p) => (
            <div key={p.id} className="product-card">
              <button type="button" className="product-card__open" onClick={() => setView(p)} aria-label={`${p.name} 자세히 보기`}>
                <div className={`product-card__photo tone-${p.tone}`}>
                  <ProductArt kind={p.art} tone={p.tone} />
                  {(p.pick || p.isNew) && <span className={`product-flag${p.isNew ? " product-flag--new" : ""}`}>{p.isNew ? "새 상품" : "추천"}</span>}
                </div>
                <b className="ellipsis">{p.name}</b>
                <small className="ellipsis">{p.desc}</small>
                <div className="price">{won(p.price)}</div>
              </button>
              {isDemo
                ? <Link href="/login?next=/shop" className="btn btn--ghost btn--sm">담기</Link>
                : <button type="button" className="btn btn--ghost btn--sm" onClick={() => add(p)}>{qtyOf(p.id) ? `담기 (${qtyOf(p.id)})` : "담기"}</button>}
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty">찾는 상품이 없어요. 다른 말로 검색하거나 조건을 바꿔 보세요.</div>
      )}
      <div className="notice">
        <Icon name="info" size={16} />
        <span>상품과 가격은 예시이며 실제 판매·결제는 되지 않아요(모의 주문).</span>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}

      {view && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label={view.name} onClick={() => setView(null)}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head"><h3 className="ellipsis">{view.name}</h3><button type="button" className="icon-btn" onClick={() => setView(null)}>닫기</button></div>
            <div className="sheet__body">
              <div className={`product-hero tone-${view.tone}`}><ProductArt kind={view.art} tone={view.tone} size="big" /></div>
              <div className="price price--big">{won(view.price)}</div>
              <div className="tag-row">
                <span className="tag">{PRODUCT_CATS.find((c) => c.id === view.cat)?.label}</span>
                {view.for.map((f) => <span key={f} className="tag">{FOR_LABEL[f]}</span>)}
                <span className="tag">{view.spec}</span>
              </div>
              <p className="product-detail">{view.detail}</p>
            </div>
            <div className="sheet__actions">
              {isDemo
                ? <Link href="/login?next=/shop" className="btn btn--primary">로그인하고 담기</Link>
                : qtyOf(view.id) > 0
                  ? <><div className="qty">
                      <button type="button" aria-label="하나 빼기" onClick={() => setQty(view.id, qtyOf(view.id) - 1)}>−</button>
                      <span>{qtyOf(view.id)}</span>
                      <button type="button" aria-label="하나 더하기" onClick={() => setQty(view.id, Math.min(99, qtyOf(view.id) + 1))}>+</button>
                    </div><button type="button" className="btn btn--primary" onClick={() => { setView(null); setDone(false); setOpen(true); }}>장바구니 보기</button></>
                  : <button type="button" className="btn btn--primary" onClick={() => add(view)}>장바구니에 담기</button>}
            </div>
          </div>
        </div>
      )}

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
                        <span className={`cart-thumb tone-${p.tone}`}><ProductArt kind={p.art} tone={p.tone} /></span>
                        <div className="grow"><b className="ellipsis">{p.name}</b><div className="muted">{won(p.price)}</div></div>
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
