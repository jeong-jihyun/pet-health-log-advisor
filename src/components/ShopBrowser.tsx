"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Icon from "./Icon";
import { AddressField, PhoneInput } from "./Fields";
import Comments from "./Comments";
import ProductArt from "./ProductArt";
import { FOR_LABEL, PRODUCT_CATS, products as SEED, SEED_LIST_PRICE, discountOf, photoOf, won, type ProductCat, type ProductFor } from "@/lib/products";
import { shippingFor, FREE_SHIPPING_FROM, type ShopProduct } from "@/lib/shop";
import { useSession } from "@/lib/session";
import { send, useCart, useWish } from "@/lib/care-client";
import type { CartItem } from "@/lib/care";

type Sort = "pick" | "low" | "high";
const FOR_FILTERS: (ProductFor | "any")[] = ["any", "dog", "cat", "rabbit"];

type Product = ShopProduct;
const SEED_LIST: Product[] = SEED.filter((p) => photoOf(p.id)).map((p) => ({ ...p, listPrice: SEED_LIST_PRICE[p.id] ?? null, imageUrl: photoOf(p.id), stock: Infinity, active: true })); // 재고는 서버 값을 받은 뒤에만 표시

/** 상품 그림: 운영자가 올린 사진이 있으면 사진, 없으면 기본 그림 */
export function ProductPic({ p, size }: { p: Product; size?: "big" }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (p.imageUrl) return <img src={p.imageUrl} alt="" className="product-img" loading="lazy" />;
  return <ProductArt kind={p.art} tone={p.tone} size={size} />;
}

const PAGE = 24;
const PETS = [["dog", "/illust/buddy.webp", "강아지"], ["cat", "/illust/lily.webp", "고양이"], ["rabbit", "/illust/coco.webp", "토끼"]] as const;

function Price({ p, big }: { p: Product; big?: boolean }) {
  const off = discountOf(p);
  return (
    <div className={`price${big ? " price--big" : ""}`}>
      {off > 0 && <><s className="price__was">{won(p.listPrice!)}</s><em className="price__off">{off}%</em> </>}{won(p.price)}
    </div>
  );
}
function Badges({ p }: { p: Product }) {
  return (
    <div className="mini-tags">
      {p.price >= FREE_SHIPPING_FROM && <span className="mini-tag mini-tag--sage">무료배송</span>}
      {Number.isFinite(p.stock) && p.stock > 0 && (p.stock <= 5
        ? <span className="mini-tag mini-tag--rose">{p.stock}개 남음</span>
        : <span className="mini-tag mini-tag--plain">재고 {p.stock.toLocaleString("ko-KR")}개</span>)}
    </div>
  );
}

export default function ShopBrowser() {
  const router = useRouter();
  const sp = useSearchParams();
  const linkedId = useParams<{ id?: string }>().id ?? null; // 공유 링크(/shop/p/번호)로 들어온 경우
  const initial = sp.get("cat") as ProductCat | null;
  const { user } = useSession();
  const [products, setProducts] = useState<Product[]>(SEED_LIST);
  const [step, setStep] = useState<"cart" | "ship">("cart");
  const [ship, setShip] = useState({ recipient: "", phone: "", postcode: "", address: "", addressDetail: "", memo: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  const [cat, setCat] = useState<ProductCat | "all">(initial && PRODUCT_CATS.some((c) => c.id === initial) ? initial : "all");
  const [who, setWho] = useState<ProductFor | "any">("any");
  const [sort, setSort] = useState<Sort>("pick");
  const [q, setQ] = useState("");
  const { items, setItems, isDemo } = useCart();
  const [open, setOpen] = useState(sp.get("cart") === "1");
  const [viewId, setViewId] = useState<string | null>(linkedId);
  const view = products.find((p) => p.id === viewId) ?? null;
  const { items: wishItems, setItems: setWishItems } = useWish();
  const wishes = wishItems ?? [];
  const [wishOnly, setWishOnly] = useState(sp.get("wish") === "1");
  const [shown, setShown] = useState(PAGE);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState("");
  useEffect(() => {
    let alive = true;
    fetch("/api/products", { cache: "no-store" }).then((r) => r.json()).then((d) => { 
      if (!alive || !Array.isArray(d.products)) return;
      setProducts(d.products);
      if (linkedId && !d.products.some((p: Product) => p.id === linkedId)) { setViewId(null); setToast("지금은 판매하지 않는 상품이에요"); setTimeout(() => setToast(""), 2500); }
    }).catch(() => {});
    return () => { alive = false; };
  }, [linkedId]);
  const cart = items ?? [];

  const list = useMemo(() => {
    const word = q.trim();
    const xs = products.filter((p) => (!wishOnly || (wishItems ?? []).includes(p.id)) && (cat === "all" || p.cat === cat)
      && (who === "any" || p.for.includes(who) || p.for.includes("all"))
      && (!word || (p.name + p.desc + p.detail).includes(word)));
    if (sort === "low") return [...xs].sort((a, b) => a.price - b.price);
    if (sort === "high") return [...xs].sort((a, b) => b.price - a.price);
    return [...xs].sort((a, b) => Number(!!b.pick) - Number(!!a.pick));
  }, [products, cat, who, sort, q, wishOnly, wishItems]);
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
    if (qtyOf(p.id) >= p.stock) { setToast(`재고가 ${p.stock}개라 더 담을 수 없어요`); setTimeout(() => setToast(""), 1800); return; }
    await setQty(p.id, Math.min(99, qtyOf(p.id) + 1));
    setToast(`담았어요 · ${p.name}`); setTimeout(() => setToast(""), 1600);
  }
  const say = (t: string, ms = 1800) => { setToast(t); setTimeout(() => setToast(""), ms); };
  const loginTo = (id?: string) => router.push(`/login?next=${encodeURIComponent(id ? `/shop/p/${id}` : "/shop?wish=1")}`);
  function closeView() {
    setViewId(null);
    if (linkedId) window.history.replaceState(null, "", "/shop");
  }
  async function toggleWish(p: Product) {
    if (isDemo) { loginTo(p.id); return; }
    const on = !wishes.includes(p.id), prev = wishes;
    setWishItems(on ? [p.id, ...wishes] : wishes.filter((x) => x !== p.id));
    try {
      await send("/api/wishlist", "PUT", { productId: p.id, on });
      say(!on ? "찜을 뺐어요" : p.stock <= 0 ? "다시 들어오면 알려 드릴게요" : "찜했어요 · 가격이 내려가면 알려 드릴게요", 2200);
    } catch { setWishItems(prev); say("찜하지 못했어요. 다시 눌러 주세요"); }
  }
  // 폰은 공유 창(카카오톡·문자 등), 안 되는 기기는 링크 복사
  async function share(p: Product) {
    const url = `${window.location.origin}/shop/p/${p.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: p.name, text: `${p.name} · ${won(p.price)}`, url }); return; }
      catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); say("링크를 복사했어요. 붙여넣어 보내 주세요", 2200); }
    catch { window.prompt("아래 링크를 복사해 주세요", url); }
  }
  const fee = shippingFor(total);
  // 배송 정보 저장(주문서 만들기) → 결제 페이지(/shop/pay). 결제가 끝나면 /shop/pay/success 에서 승인한다.
  async function makeOrder() {
    setPaying(true); setErrs({});
    try {
      const j = await send("/api/orders", "POST", ship) as { order: { code: string } };
      router.push(`/shop/pay?order=${encodeURIComponent(j.order.code)}`);
    } catch (e) {
      setErrs((e as { errors?: Record<string, string> }).errors ?? { form: "주문을 만들지 못했어요. 잠시 뒤 다시 눌러 주세요." });
    } finally { setPaying(false); }
  }

  // 검색·조건이 없을 때만 진열 코너를 보여 준다
  const plain = !wishOnly && cat === "all" && who === "any" && !q.trim();
  const live = products.filter((p) => p.stock > 0);
  const best = live.filter((p) => (p.sold ?? 0) > 0).sort((a, b) => (b.sold ?? 0) - (a.sold ?? 0));
  const corners: [string, string, Product[]][] = [
    ["많이 찾는 상품", "실제 주문이 많은 순서예요", best.length >= 4 ? best : []],
    ["할인 상품", "지금 가격이 내려간 상품", live.filter((p) => discountOf(p) > 0).sort((a, b) => discountOf(b) - discountOf(a))],
    ["추천 상품", "처음이라면 여기부터 둘러보세요", live.filter((p) => p.pick)],
    ["새로 들어왔어요", "이번에 진열한 상품", live.filter((p) => p.isNew)],
  ];
  const card = (p: Product) => (
            <div key={p.id} className="product-card">
              <button type="button" className="product-card__open" onClick={() => setViewId(p.id)} aria-label={`${p.name} 자세히 보기`}>
                <div className={`product-card__photo tone-${p.tone}`}>
                  <ProductPic p={p} />
                  {p.stock <= 0 && <span className="product-flag product-flag--out">품절</span>}
                  {(p.pick || p.isNew) && p.stock > 0 && <span className={`product-flag${p.isNew ? " product-flag--new" : ""}`}>{p.isNew ? "새 상품" : "추천"}</span>}
                </div>
                <b className="ellipsis">{p.name}</b>
                <small className="ellipsis">{p.spec ? `${p.spec} · ` : ""}{p.desc}</small>
                <Price p={p} />
                <Badges p={p} />
              </button>
              <button type="button" className={`wish-btn${wishes.includes(p.id) ? " is-on" : ""}`} aria-pressed={wishes.includes(p.id)} aria-label={`${p.name} 찜하기`} onClick={() => void toggleWish(p)}><Icon name="heart" size={18} /></button>
              {isDemo
                ? <Link href="/login?next=/shop" className="btn btn--ghost btn--sm">담기</Link>
                : p.stock <= 0 ? <button type="button" className="btn btn--ghost btn--sm" onClick={() => void toggleWish(p)}>{wishes.includes(p.id) ? "입고 알림 신청됨" : "입고 알림 받기"}</button>
                : <button type="button" className="btn btn--ghost btn--sm" onClick={() => add(p)}>{qtyOf(p.id) ? `담기 (${qtyOf(p.id)})` : "담기"}</button>}
            </div>
  );

  return (
    <>
      <label className="search">
        <Icon name="search" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="상품을 검색해 보세요" aria-label="상품 검색" />
      </label>
      <div className="chips">
        <button type="button" className={`chip${cat === "all" && !wishOnly ? " is-active" : ""}`} onClick={() => { setCat("all"); setWishOnly(false); }}>전체</button>
        <button type="button" className={`chip chip--wish${wishOnly ? " is-active" : ""}`} aria-pressed={wishOnly} onClick={() => { if (isDemo) { loginTo(); return; } setWishOnly(!wishOnly); setCat("all"); setWho("any"); }}><Icon name="heart" size={14} /> 찜{wishes.length ? ` ${wishes.length}` : ""}</button>
        {PRODUCT_CATS.map((c) => (
          <button key={c.id} type="button" className={`chip${cat === c.id && !wishOnly ? " is-active" : ""}`} onClick={() => { setCat(c.id); setWishOnly(false); }}>{c.label}</button>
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
      {plain && (
        <>
          <div className="shop-banner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/illust/hero.webp" alt="" />
            <div><small>오늘의 진열</small><b>매일 쓰는 것부터<br />작은 선물까지</b><span>{FREE_SHIPPING_FROM.toLocaleString("ko-KR")}원 이상 무료배송</span></div>
          </div>
          <div className="shop-pets">
            {PETS.map(([k, img, label]) => (
              <button key={k} type="button" onClick={() => setWho(k)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt="" /><b>{label} 상품</b><small>{products.filter((p) => p.for.includes(k) || p.for.includes("all")).length}개</small>
              </button>
            ))}
          </div>
          {corners.filter(([, , xs]) => xs.length > 0).map(([title, sub, xs]) => (
            <section key={title} className="shop-corner" aria-label={title}>
              <div className="section-head"><h2>{title}</h2><span className="muted">{sub}</span></div>
              <div className="shop-row">{xs.slice(0, 10).map(card)}</div>
            </section>
          ))}
        </>
      )}
      <div className="section-head">
        <h2>{wishOnly ? "찜한 상품" : plain ? "전체 상품" : "상품"} <span className="muted">{list.length}개</span></h2>
        {isDemo ? <Link href="/login?next=/shop" className="link">로그인하고 담기</Link>
          : <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setDone(false); setStep("cart"); setOpen(true); }}><Icon name="bag" size={16} /> 장바구니 {count}</button>}
      </div>
      {list.length ? (
        <div className="shop-grid">
          {list.slice(0, shown).map(card)}
        </div>
      ) : (
        <div className="card empty">{wishOnly && !q.trim() ? "아직 찜한 상품이 없어요. 마음에 드는 상품의 하트를 눌러 보세요. 가격이 내려가거나 다시 들어오면 알려 드려요." : "찾는 상품이 없어요. 다른 말로 검색하거나 조건을 바꿔 보세요."}</div>
      )}
      {list.length > shown && <button type="button" className="btn btn--ghost btn--block shop-more" onClick={() => setShown((n) => n + PAGE)}>상품 더 보기 ({shown}/{list.length})</button>}
      <div className="notice">
        <Icon name="info" size={16} />
        <span>{FREE_SHIPPING_FROM.toLocaleString("ko-KR")}원 이상 무료배송. 결제는 토스페이먼츠 <b>시험 모드</b>라 실제 돈이 나가지 않아요(시험용 카드로 결제 흐름만 진행). <Link href="/orders" className="link">내 주문</Link></span>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}

      {view && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label={view.name} onClick={closeView}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head"><h3 className="ellipsis">{view.name}</h3><button type="button" className="icon-btn" onClick={closeView}>닫기</button></div>
            <div className="sheet__body">
              <div className={`product-hero tone-${view.tone}`}><ProductPic p={view} size="big" /></div>
              <Price p={view} big />
              <Badges p={view} />
              <div className="view-tools">
                <button type="button" className={`btn btn--ghost btn--sm wish-tool${wishes.includes(view.id) ? " is-on" : ""}`} aria-pressed={wishes.includes(view.id)} onClick={() => void toggleWish(view)}><Icon name="heart" size={16} /> {wishes.includes(view.id) ? "찜했어요" : "찜하기"}</button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => void share(view)}><Icon name="share" size={16} /> 공유하기</button>
              </div>
              <div className="tag-row">
                <span className="tag">{PRODUCT_CATS.find((c) => c.id === view.cat)?.label}</span>
                {view.for.map((f) => <span key={f} className="tag">{FOR_LABEL[f]}</span>)}
                <span className="tag">{view.spec}</span>
                {view.stock <= 0 && <span className="tag">품절</span>}
              </div>
              <p className="product-detail">{view.detail}</p>
              <Comments key={view.id} productId={view.id} />
            </div>
            <div className="sheet__actions">
              {isDemo
                ? <Link href={`/login?next=${encodeURIComponent(`/shop/p/${view.id}`)}`} className="btn btn--primary">로그인하고 담기</Link>
                : qtyOf(view.id) > 0
                  ? <><div className="qty">
                      <button type="button" aria-label="하나 빼기" onClick={() => setQty(view.id, qtyOf(view.id) - 1)}>−</button>
                      <span>{qtyOf(view.id)}</span>
                      <button type="button" aria-label="하나 더하기" disabled={qtyOf(view.id) >= view.stock} onClick={() => setQty(view.id, Math.min(99, qtyOf(view.id) + 1))}>+</button>
                    </div><button type="button" className="btn btn--primary" onClick={() => { closeView(); setDone(false); setStep("cart"); setOpen(true); }}>장바구니 보기</button></>
                  : view.stock <= 0 ? <button type="button" className="btn btn--primary" onClick={() => void toggleWish(view)}>{wishes.includes(view.id) ? "입고 알림 신청됨" : "입고되면 알림 받기"}</button>
                  : <button type="button" className="btn btn--primary" onClick={() => add(view)}>장바구니에 담기</button>}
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
                  <div className="field">
                    <label className="field-label" htmlFor="ship-recipient">받는 분 <em>필수</em></label>
                    <input id="ship-recipient" className="input" placeholder="이름" value={ship.recipient} onChange={(e) => setShip({ ...ship, recipient: e.target.value })} />
                    {errs.recipient && <p className="field-error">{errs.recipient}</p>}
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="ship-phone">연락처 <em>필수</em></label>
                    <PhoneInput id="ship-phone" value={ship.phone} onChange={(phone) => setShip({ ...ship, phone })} />
                    {errs.phone && <p className="field-error">{errs.phone}</p>}
                  </div>
                  <AddressField idPrefix="ship" value={ship} onChange={(a) => setShip((x) => ({ ...x, postcode: a.postcode, address: a.address, addressDetail: a.addressDetail }))} errors={errs} />
                  <div className="field">
                    <label className="field-label" htmlFor="ship-memo">배송 메모</label>
                    <input id="ship-memo" className="input" placeholder="예: 문 앞에 두어 주세요" value={ship.memo} onChange={(e) => setShip({ ...ship, memo: e.target.value })} />
                    {errs.memo && <p className="field-error">{errs.memo}</p>}
                  </div>
                  <div className="order__sum"><span>상품 {won(total)} + 배송비 {won(fee)}</span><b>결제 {won(total + fee)}</b></div>
                  <div className="notice"><span>토스페이먼츠 <b>시험 모드</b>예요. 실제로 돈이 나가지 않아요.</span></div>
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
                        <div className="grow"><b className="ellipsis">{p.name}</b><div className="muted">{won(p.price)}{p.spec ? ` · ${p.spec}` : ""}{p.stock <= 0 ? " · 품절" : Number.isFinite(p.stock) ? ` · 재고 ${p.stock.toLocaleString("ko-KR")}개` : ""}</div></div>
                        <div className="qty">
                          <button type="button" aria-label="하나 빼기" onClick={() => setQty(p.id, c.qty - 1)}>−</button>
                          <span>{c.qty}</span>
                          <button type="button" aria-label="하나 더하기" disabled={c.qty >= p.stock} onClick={() => setQty(p.id, Math.min(99, c.qty + 1))}>+</button>
                        </div>
                      </div>
                    );
                  })}</div>}
            </div>
            <div className="sheet__actions">
              {step === "ship"
                ? <><button type="button" className="btn btn--ghost" onClick={() => setStep("cart")}>뒤로</button><button type="button" className="btn btn--primary" disabled={paying} onClick={makeOrder}>{paying ? "주문서 만드는 중…" : "결제 수단 고르기"}</button></>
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
