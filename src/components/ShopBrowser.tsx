"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "./Icon";
import ProductArt from "./ProductArt";
import { FOR_LABEL, PRODUCT_CATS, products as SEED, won, type ProductCat, type ProductFor } from "@/lib/products";
import { shippingFor, FREE_SHIPPING_FROM, type ShopProduct } from "@/lib/shop";
import { useSession } from "@/lib/session";
import { send, useCart } from "@/lib/care-client";
import type { CartItem } from "@/lib/care";

type Sort = "pick" | "low" | "high";
const FOR_FILTERS: (ProductFor | "any")[] = ["any", "dog", "cat", "rabbit"];

type Product = ShopProduct;
const SEED_LIST: Product[] = SEED.map((p) => ({ ...p, imageUrl: null, stock: 100, active: true }));

/** 상품 그림: 운영자가 올린 사진이 있으면 사진, 없으면 기본 그림 */
export function ProductPic({ p, size }: { p: Product; size?: "big" }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (p.imageUrl) return <img src={p.imageUrl} alt="" className="product-img" loading="lazy" />;
  return <ProductArt kind={p.art} tone={p.tone} size={size} />;
}

// 토스페이먼츠 결제창 SDK(v2) 불러오기
type TossFn = (key: string) => { payment: (o: { customerKey: string }) => { requestPayment: (o: Record<string, unknown>) => Promise<void> } };
function loadToss(): Promise<TossFn> {
  const w = window as unknown as { TossPayments?: TossFn };
  if (w.TossPayments) return Promise.resolve(w.TossPayments);
  return new Promise((ok, no) => {
    const sc = document.createElement("script");
    sc.src = "https://js.tosspayments.com/v2/standard";
    sc.onload = () => (w.TossPayments ? ok(w.TossPayments) : no(new Error("toss")));
    sc.onerror = () => no(new Error("toss"));
    document.head.appendChild(sc);
  });
}

export default function ShopBrowser({ tossClientKey }: { tossClientKey: string }) {
  const sp = useSearchParams();
  const initial = sp.get("cat") as ProductCat | null;
  const { user } = useSession();
  const [products, setProducts] = useState<Product[]>(SEED_LIST);
  const [step, setStep] = useState<"cart" | "ship">("cart");
  const [ship, setShip] = useState({ recipient: "", phone: "", address: "", memo: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/products", { cache: "no-store" }).then((r) => r.json()).then((d) => { if (alive && Array.isArray(d.products)) setProducts(d.products); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const [cat, setCat] = useState<ProductCat | "all">(initial && PRODUCT_CATS.some((c) => c.id === initial) ? initial : "all");
  const [who, setWho] = useState<ProductFor | "any">("any");
  const [sort, setSort] = useState<Sort>("pick");
  const [q, setQ] = useState("");
  const { items, setItems, isDemo } = useCart();
  const [open, setOpen] = useState(sp.get("cart") === "1");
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
  }, [products, cat, who, sort, q]);
  const count = cart.reduce((n, c) => n + c.qty, 0);
  const total = cart.reduce((n, c) => n + (products.find((p) => p.id === c.productId)?.price ?? 0) * c.qty, 0);
  const qtyOf = (id: string) => cart.find((c) => c.productId === id)?.qty ?? 0;

  async function setQty(productId: string, qty: number) {
    const prev = cart;
    const next: CartItem[] = qty <= 0 ? cart.filter((c) => c.productId !== productId)
      : cart.some((c) => c.productId === productId) ? cart.map((c) => (c.productId === productId ? { ...c, qty } : c)) : [...cart, { productId, qty }];
    setItems(next);
    await send("/api/cart", "PUT", { productId, qty }).catch((e) => {
      setItems(prev);
      setToast((e as { status?: number }).status === 400 ? "재고가 부족해요" : "담지 못했어요. 다시 눌러 주세요");
      setTimeout(() => setToast(""), 1800);
    });
  }
  async function add(p: Product) {
    await setQty(p.id, Math.min(99, qtyOf(p.id) + 1));
    setToast(`${p.name}을(를) 담았어요`); setTimeout(() => setToast(""), 1600);
  }
  const fee = shippingFor(total);
  // 주문서 만들기 → 토스 결제창 열기(시험 모드). 결제가 끝나면 /shop/pay/success 에서 승인한다.
  async function pay() {
    setPaying(true); setErrs({});
    try {
      const j = await send("/api/orders", "POST", ship) as { order: { code: string; total: number }; orderName: string; customerKey: string };
      const Toss = await loadToss();
      await Toss(tossClientKey).payment({ customerKey: j.customerKey }).requestPayment({
        method: "CARD", amount: { currency: "KRW", value: j.order.total }, orderId: j.order.code, orderName: j.orderName,
        successUrl: location.origin + "/shop/pay/success", failUrl: location.origin + "/shop/pay/fail",
        customerEmail: user?.email ?? undefined, customerName: ship.recipient,
      });
    } catch (e) {
      const er = e as { errors?: Record<string, string>; code?: string; message?: string };
      if (er.errors) setErrs(er.errors);
      else if (er.code === "USER_CANCEL" || er.code === "PAY_PROCESS_CANCELED") setErrs({ form: "결제를 취소했어요. 다시 누르면 이어서 결제할 수 있어요." });
      else setErrs({ form: er.message ? `결제창을 열지 못했어요: ${er.message}` : "결제창을 열지 못했어요. 잠시 뒤 다시 눌러 주세요." });
    } finally { setPaying(false); }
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
          : <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setDone(false); setStep("cart"); setOpen(true); }}><Icon name="bag" size={16} /> 장바구니 {count}</button>}
      </div>
      {list.length ? (
        <div className="shop-grid">
          {list.map((p) => (
            <div key={p.id} className="product-card">
              <button type="button" className="product-card__open" onClick={() => setView(p)} aria-label={`${p.name} 자세히 보기`}>
                <div className={`product-card__photo tone-${p.tone}`}>
                  <ProductPic p={p} />
                  {p.stock <= 0 && <span className="product-flag product-flag--out">품절</span>}
                  {(p.pick || p.isNew) && p.stock > 0 && <span className={`product-flag${p.isNew ? " product-flag--new" : ""}`}>{p.isNew ? "새 상품" : "추천"}</span>}
                </div>
                <b className="ellipsis">{p.name}</b>
                <small className="ellipsis">{p.desc}</small>
                <div className="price">{won(p.price)}</div>
              </button>
              {isDemo
                ? <Link href="/login?next=/shop" className="btn btn--ghost btn--sm">담기</Link>
                : <button type="button" className="btn btn--ghost btn--sm" disabled={p.stock <= 0} onClick={() => add(p)}>{p.stock <= 0 ? "품절" : qtyOf(p.id) ? `담기 (${qtyOf(p.id)})` : "담기"}</button>}
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty">찾는 상품이 없어요. 다른 말로 검색하거나 조건을 바꿔 보세요.</div>
      )}
      <div className="notice">
        <Icon name="info" size={16} />
        <span>{FREE_SHIPPING_FROM.toLocaleString("ko-KR")}원 이상 무료배송. 결제는 토스페이먼츠 <b>시험 모드</b>라 실제 돈이 나가지 않아요(시험용 카드로 결제 흐름만 진행). <Link href="/orders" className="link">내 주문</Link></span>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}

      {view && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label={view.name} onClick={() => setView(null)}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head"><h3 className="ellipsis">{view.name}</h3><button type="button" className="icon-btn" onClick={() => setView(null)}>닫기</button></div>
            <div className="sheet__body">
              <div className={`product-hero tone-${view.tone}`}><ProductPic p={view} size="big" /></div>
              <div className="price price--big">{won(view.price)}</div>
              <div className="tag-row">
                <span className="tag">{PRODUCT_CATS.find((c) => c.id === view.cat)?.label}</span>
                {view.for.map((f) => <span key={f} className="tag">{FOR_LABEL[f]}</span>)}
                <span className="tag">{view.spec}</span>
                <span className="tag">{view.stock > 0 ? `재고 ${view.stock}` : "품절"}</span>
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
                    </div><button type="button" className="btn btn--primary" onClick={() => { setView(null); setDone(false); setStep("cart"); setOpen(true); }}>장바구니 보기</button></>
                  : <button type="button" className="btn btn--primary" disabled={view.stock <= 0} onClick={() => add(view)}>{view.stock <= 0 ? "품절" : "장바구니에 담기"}</button>}
            </div>
          </div>
        </div>
      )}

      {open && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="장바구니" onClick={() => setOpen(false)}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head"><h3>{step === "ship" ? "배송 정보" : "장바구니"}</h3><button type="button" className="icon-btn" onClick={() => setOpen(false)}>닫기</button></div>
            <div className="sheet__body">
              {step === "ship" ? (
                <div className="ship-form">
                  {([["recipient", "받는 분", "이름"], ["phone", "연락처", "010-0000-0000"], ["address", "주소", "도로명 주소와 상세 주소"], ["memo", "배송 메모", "예: 문 앞에 두어 주세요"]] as const).map(([k, label, ph]) => (
                    <div key={k} className="field">
                      <label className="field-label" htmlFor={`ship-${k}`}>{label}</label>
                      <input id={`ship-${k}`} className="input" placeholder={ph} inputMode={k === "phone" ? "tel" : undefined} value={ship[k]} onChange={(e) => setShip({ ...ship, [k]: e.target.value })} />
                      {errs[k] && <p className="field-error">{errs[k]}</p>}
                    </div>
                  ))}
                  <div className="order__sum"><span>상품 {won(total)} + 배송비 {won(fee)}</span><b>결제 {won(total + fee)}</b></div>
                  <div className="notice"><span>토스페이먼츠 <b>시험 모드</b>예요. 결제창에서 아무 카드나 골라 진행해도 실제로 돈이 나가지 않아요.</span></div>
                  {errs.form && <p className="field-error">{errs.form}</p>}
                </div>
              ) : done ? <div className="empty"><b>주문이 완료됐어요.</b></div>
                : cart.length === 0 ? <div className="empty">담은 상품이 없어요.</div>
                : <div className="list">{cart.map((c) => {
                    const p = products.find((x) => x.id === c.productId);
                    if (!p) return null;
                    return (
                      <div key={c.productId} className="list-item">
                        <span className={`cart-thumb tone-${p.tone}`}><ProductPic p={p} /></span>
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
              {step === "ship"
                ? <><button type="button" className="btn btn--ghost" onClick={() => setStep("cart")}>뒤로</button><button type="button" className="btn btn--primary" disabled={paying} onClick={pay}>{paying ? "결제창 여는 중…" : `${won(total + fee)} 결제하기`}</button></>
                : done || cart.length === 0
                ? <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>닫기</button>
                : <><div className="cart-total">합계 <b>{won(total)}</b>{fee ? <small className="muted"> + 배송비 {won(fee)}</small> : <small className="muted"> 무료배송</small>}</div><button type="button" className="btn btn--primary" onClick={() => { setErrs({}); setShip((x) => ({ ...x, recipient: x.recipient || user?.name || "" })); setStep("ship"); }}>주문하기</button></>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
