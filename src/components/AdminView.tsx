"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "./Icon";
import ProductArt from "./ProductArt";
import { AddressField, ImagePick, NumberInput, PhoneInput } from "./Fields";
import { joinSpec, parseSpec, SPEC_UNITS, type SpecUnit } from "@/lib/format";
import { NeedLogin } from "./LoginGate";
import { CommentThread } from "./Comments";
import type { Comment } from "@/lib/comments";
import { OrderCard, ConfirmButton } from "./Orders";
import { useSession } from "@/lib/session";
import { send, uploadImage } from "@/lib/care-client";
import { FOR_LABEL, PRODUCT_CATS, won } from "@/lib/products";
import { ORDER_STATUS, type Order, type OrderStatus, type ShopProduct } from "@/lib/shop";
import { BUSINESS_KIND, type Business, type BusinessKind } from "@/lib/business";

type Tab = "products" | "orders" | "comments" | "businesses" | "admins";
const TABS: [Tab, string][] = [["products", "상품"], ["orders", "주문"], ["comments", "댓글"], ["businesses", "업체"], ["admins", "운영자"]];
const ARTS = ["bag", "can", "pouch", "bone", "stick", "jar", "bottle", "brush", "pad", "ball", "mouse", "rope", "wand", "bowl", "bed", "leash", "carrier", "scratcher", "hay", "clipper"] as const;
const TONES = ["sage", "blue", "lav", "sand", "rose"] as const;

function useAdminList<T>(url: string, key: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const load = useCallback(() => { fetch(url, { cache: "no-store" }).then((r) => r.json()).then((d) => setItems(d[key] ?? [])).catch(() => setItems([])); }, [url, key]);
  useEffect(() => { load(); }, [load]);
  return { items, setItems, reload: load };
}
const errOf = (e: unknown) => (e as { errors?: Record<string, string> }).errors ?? { form: (e as { message?: string }).message ?? "저장하지 못했어요." };

/* ---------- 상품 ---------- */
type PForm = { id?: string; name: string; desc: string; detail: string; amount: string; unit: SpecUnit; price: string; listPrice: string; stock: string; cat: string; for: string[]; art: string; tone: string; imageUrl: string | null; active: boolean; pick: boolean; isNew: boolean };
const emptyP: PForm = { name: "", desc: "", detail: "", amount: "", unit: "g", price: "", listPrice: "", stock: "50", cat: "food", for: ["dog"], art: "bag", tone: "sage", imageUrl: null, active: true, pick: false, isNew: true };

function ProductsTab() {
  const { items, setItems } = useAdminList<ShopProduct>("/api/admin/products", "products");
  const [f, setF] = useState<PForm | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const edit = (p: ShopProduct) => setF({ id: p.id, name: p.name, desc: p.desc, detail: p.detail, ...parseSpec(p.spec), price: String(p.price), listPrice: p.listPrice ? String(p.listPrice) : "", stock: String(p.stock), cat: p.cat, for: p.for, art: p.art, tone: p.tone, imageUrl: p.imageUrl, active: p.active, pick: !!p.pick, isNew: !!p.isNew });

  async function save() {
    if (!f) return;
    setBusy(true); setErrs({});
    try {
      const body = { ...f, spec: joinSpec(f.amount, f.unit), price: Number(f.price), listPrice: f.listPrice ? Number(f.listPrice) : null, stock: Number(f.stock) };
      const j = await send(f.id ? `/api/admin/products/${f.id}` : "/api/admin/products", f.id ? "PATCH" : "POST", body);
      const p = j.product as ShopProduct;
      setItems((xs) => (f.id ? (xs ?? []).map((x) => (x.id === p.id ? p : x)) : [p, ...(xs ?? [])]));
      setF(null);
    } catch (e) { setErrs(errOf(e)); } finally { setBusy(false); }
  }
  async function remove(id: string) {
    await send(`/api/admin/products/${id}`, "DELETE").catch(() => {});
    setItems((xs) => (xs ?? []).filter((x) => x.id !== id)); setF(null);
  }
  async function photo(file: File | undefined) {
    if (!file || !f) return;
    setBusy(true);
    try { const imageUrl = await uploadImage(file); setF((x) => (x ? { ...x, imageUrl, active: x.imageUrl ? x.active : true } : x)); } catch { setErrs({ form: "사진을 올리지 못했어요." }); } finally { setBusy(false); }
  }
  const list = (items ?? []).filter((p) => !q || p.name.includes(q));

  return (
    <>
      <div className="admin-bar">
        <input className="input" placeholder="상품 이름 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="btn btn--primary btn--sm" onClick={() => { setErrs({}); setF({ ...emptyP }); }}><Icon name="plus" size={16} /> 상품 등록</button>
      </div>
      {items == null ? <div className="empty">불러오는 중…</div> : (
        <div className="list">
          {list.map((p) => (
            <button key={p.id} type="button" className={`list-item admin-row${p.active ? "" : " is-faded"}`} onClick={() => { setErrs({}); edit(p); }}>
              <span className={`cart-thumb tone-${p.tone}`}>{p.imageUrl ? <img src={p.imageUrl} alt="" className="product-img" /> : <ProductArt kind={p.art} tone={p.tone} />}</span>
              <div className="grow"><b className="ellipsis">{p.name}</b><div className="muted">{p.spec ? `${p.spec} · ` : ""}{won(p.price)} · 재고 {p.stock.toLocaleString("ko-KR")}{p.active ? "" : p.imageUrl ? " · 판매 중지" : " · 보류(사진 없음)"}</div></div>
              <Icon name="chevron" size={16} />
            </button>
          ))}
        </div>
      )}
      {f && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="상품 편집" onClick={() => setF(null)}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head"><h3>{f.id ? "상품 수정" : "상품 등록"}</h3><button type="button" className="icon-btn" onClick={() => setF(null)}>닫기</button></div>
            <div className="sheet__body">
              <div className="admin-photo">
                <span className={`product-hero tone-${f.tone}`}>{f.imageUrl ? <img src={f.imageUrl} alt="" className="product-img" /> : <ProductArt kind={f.art as typeof ARTS[number]} tone={f.tone as typeof TONES[number]} size="big" />}</span>
                <ImagePick busy={busy} label={f.imageUrl ? "사진 바꾸기" : "사진 올리기"} onFiles={(fs) => void photo(fs[0])}>
                {f.imageUrl && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setF({ ...f, imageUrl: null })}>사진 빼기(판매 보류)</button>}
                </ImagePick>
              </div>
              {([["name", "상품 이름"], ["desc", "한 줄 설명"]] as const).map(([k, l]) => (
                <div key={k} className="field"><label className="field-label">{l}</label><input className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />{errs[k] && <p className="field-error">{errs[k]}</p>}</div>
              ))}
              <div className="field"><label className="field-label" htmlFor="p-amount">용량·무게</label>
                <div className="spec-row">
                  <input id="p-amount" className={`input${f.unit === "직접 입력" ? "" : " input--num"}`} inputMode={f.unit === "직접 입력" ? "text" : "decimal"} maxLength={30} placeholder={f.unit === "직접 입력" ? "예: 85g × 12개" : "예: 500"} value={f.amount}
                    onChange={(e) => setF({ ...f, amount: f.unit === "직접 입력" ? e.target.value : e.target.value.replace(/[^\d.]/g, "") })} />
                  <select className="input" aria-label="단위" value={f.unit} onChange={(e) => { const unit = e.target.value as SpecUnit; setF({ ...f, unit, amount: unit === "직접 입력" ? f.amount : f.amount.match(/^\d+(\.\d+)?/)?.[0] ?? "" }); }}>
                    {SPEC_UNITS.map((u) => <option key={u}>{u}</option>)}
                  </select>
                </div>
                {f.amount && <p className="muted">화면 표시: {joinSpec(f.amount, f.unit)}</p>}
              </div>
              <div className="field-row field-row--2">
                <div className="field"><label className="field-label" htmlFor="p-price">가격</label><NumberInput id="p-price" unit="원" max={8} value={f.price} onChange={(price) => setF({ ...f, price })} />{errs.price && <p className="field-error">{errs.price}</p>}</div>
                <div className="field"><label className="field-label" htmlFor="p-list">할인 전 가격(선택)</label><NumberInput id="p-list" unit="원" max={8} value={f.listPrice} onChange={(listPrice) => setF({ ...f, listPrice })} />{errs.listPrice && <p className="field-error">{errs.listPrice}</p>}</div>
                <div className="field"><label className="field-label" htmlFor="p-stock">재고</label><NumberInput id="p-stock" unit="개" max={6} value={f.stock} onChange={(stock) => setF({ ...f, stock })} />{errs.stock && <p className="field-error">{errs.stock}</p>}</div>
              </div>
              <div className="field"><span className="field-label">분류</span><div className="seg">{PRODUCT_CATS.map((c) => <button key={c.id} type="button" className={`seg__item${f.cat === c.id ? " is-active" : ""}`} onClick={() => setF({ ...f, cat: c.id })}>{c.label}</button>)}</div></div>
              <div className="field"><span className="field-label">누구를 위한 상품</span><div className="tag-pick">{(["dog", "cat", "rabbit", "all"] as const).map((w) => (
                <button key={w} type="button" className={`chip${f.for.includes(w) ? " is-active" : ""}`} onClick={() => setF({ ...f, for: f.for.includes(w) ? f.for.filter((x) => x !== w) : [...f.for, w] })}>{FOR_LABEL[w]}</button>
              ))}</div></div>
              <div className="field"><label className="field-label">상세 설명</label><textarea className="input" rows={3} value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} /></div>
              {!f.imageUrl && (
                <div className="field"><span className="field-label">기본 그림·색</span>
                  <div className="tag-pick">{ARTS.map((a) => <button key={a} type="button" className={`art-pick tone-${f.tone}${f.art === a ? " is-active" : ""}`} aria-label={a} onClick={() => setF({ ...f, art: a })}><ProductArt kind={a} tone={f.tone as typeof TONES[number]} /></button>)}</div>
                  <div className="tag-pick" style={{ marginTop: 8 }}>{TONES.map((t) => <button key={t} type="button" className={`tone-dot tone-${t}${f.tone === t ? " is-active" : ""}`} aria-label={t} onClick={() => setF({ ...f, tone: t })} />)}</div>
                </div>
              )}
              <div className="tag-pick">
                {([["active", "판매 중"], ["pick", "추천"], ["isNew", "새 상품"]] as const).map(([k, l]) => (
                  <button key={k} type="button" className={`chip${f[k] && (k !== "active" || f.imageUrl) ? " is-active" : ""}`} aria-pressed={f[k]} disabled={k === "active" && !f.imageUrl} onClick={() => setF({ ...f, [k]: !f[k] })}>{k === "active" && !f.imageUrl ? "보류" : <>{f[k] ? "✓ " : ""}{l}</>}</button>
                ))}
              </div>
              {!f.imageUrl && <p className="muted">사진이 없으면 쇼핑 화면에 나오지 않아요(보류). 사진을 올리면 판매할 수 있어요.</p>}
              {errs.form && <p className="field-error">{errs.form}</p>}
              {f.id && <div style={{ marginTop: 16 }}><ConfirmButton label="상품 삭제" confirm="삭제할까요? (주문 기록은 남아요)" onYes={() => remove(f.id!)} /></div>}
            </div>
            <div className="sheet__actions"><button type="button" className="btn btn--ghost" onClick={() => setF(null)}>취소</button><button type="button" className="btn btn--primary" disabled={busy} onClick={save}>{busy ? "저장 중…" : "저장"}</button></div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- 주문 ---------- */
const NEXT: Partial<Record<OrderStatus, [OrderStatus, string][]>> = {
  paid: [["preparing", "준비 시작"], ["cancelled", "취소·환불"]],
  preparing: [["shipping", "배송 시작"], ["cancelled", "취소·환불"]],
  shipping: [["delivered", "배송 완료"]],
};
function OrdersTab() {
  const { items, setItems } = useAdminList<Order>("/api/admin/orders", "orders");
  const [filter, setFilter] = useState<OrderStatus | "open">("open");
  const [msg, setMsg] = useState("");
  async function move(o: Order, status: OrderStatus) {
    setMsg("");
    try { const j = await send(`/api/admin/orders/${o.id}`, "PATCH", { status }); setItems((xs) => (xs ?? []).map((x) => (x.id === o.id ? { ...x, ...(j.order as Order) } : x))); }
    catch (e) { setMsg((e as { message?: string }).message ?? "바꾸지 못했어요."); }
  }
  const list = (items ?? []).filter((o) => (filter === "open" ? ["paid", "preparing", "shipping"].includes(o.status) : o.status === filter));
  return (
    <>
      <div className="chips">
        {(["open", "paid", "preparing", "shipping", "delivered", "cancelled"] as const).map((s) => (
          <button key={s} type="button" className={`chip${filter === s ? " is-active" : ""}`} onClick={() => setFilter(s)}>
            {s === "open" ? "처리할 주문" : ORDER_STATUS[s]} {(items ?? []).filter((o) => (s === "open" ? ["paid", "preparing", "shipping"].includes(o.status) : o.status === s)).length}
          </button>
        ))}
      </div>
      {msg && <div className="notice notice--warn"><Icon name="alert" size={16} /><span>{msg}</span></div>}
      {items == null ? <div className="empty">불러오는 중…</div> : list.length === 0 ? <div className="card empty">해당하는 주문이 없어요.</div>
        : list.map((o) => (
          <OrderCard key={o.id} o={o}>
            <div className="order__actions">{(NEXT[o.status] ?? []).map(([s, l]) => s === "cancelled"
              ? <ConfirmButton key={s} label={l} confirm="취소하면 결제도 환불돼요." onYes={() => move(o, s)} />
              : <button key={s} type="button" className="btn btn--primary btn--sm" onClick={() => move(o, s)}>{l}</button>)}</div>
          </OrderCard>
        ))}
    </>
  );
}

/* ---------- 업체 ---------- */
type BForm = { id?: string; name: string; kind: BusinessKind; postcode: string; address: string; addressDetail: string; phone: string; hours: string; ownerEmail: string; active: boolean };
function BusinessesTab() {
  const { items, setItems } = useAdminList<Business>("/api/admin/businesses", "businesses");
  const [f, setF] = useState<BForm | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  async function save() {
    if (!f) return;
    setErrs({});
    try {
      const j = await send(f.id ? `/api/admin/businesses/${f.id}` : "/api/admin/businesses", f.id ? "PATCH" : "POST", f);
      const b = j.business as Business;
      setItems((xs) => (f.id ? (xs ?? []).map((x) => (x.id === b.id ? b : x)) : [b, ...(xs ?? [])]));
      setF(null);
    } catch (e) { setErrs(errOf(e)); }
  }
  return (
    <>
      <div className="admin-bar"><span className="muted grow">업체를 등록하면 담당자 메일로 초대 메일이 가고, 그 메일로 로그인하면 ‘업체 화면’이 열려요.</span>
        <button type="button" className="btn btn--primary btn--sm" onClick={() => { setErrs({}); setF({ name: "", kind: "vet", postcode: "", address: "", addressDetail: "", phone: "", hours: "", ownerEmail: "", active: true }); }}><Icon name="plus" size={16} /> 업체 등록</button></div>
      {items == null ? <div className="empty">불러오는 중…</div> : items.length === 0 ? <div className="card empty">등록된 업체가 없어요.</div> : (
        <div className="list">{items.map((b) => (
          <button key={b.id} type="button" className={`list-item admin-row${b.active ? "" : " is-faded"}`} onClick={() => { setErrs({}); setF({ ...b, ownerEmail: b.ownerEmail ?? "" }); }}>
            <span className="ico ico--blue"><Icon name={b.kind === "vet" ? "stetho" : b.kind === "grooming" ? "scissors" : "home"} size={18} /></span>
            <div className="grow"><b>{b.name}</b><div className="muted">{BUSINESS_KIND[b.kind]} · {b.phone ? `${b.phone} · ` : ""}{b.ownerEmail}{b.active ? "" : " · 중지"}</div></div>
            <Icon name="chevron" size={16} />
          </button>
        ))}</div>
      )}
      {f && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="업체" onClick={() => setF(null)}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head"><h3>{f.id ? "업체 수정" : "업체 등록"}</h3><button type="button" className="icon-btn" onClick={() => setF(null)}>닫기</button></div>
            <div className="sheet__body">
              <div className="field"><span className="field-label">종류</span><div className="seg">{(Object.keys(BUSINESS_KIND) as BusinessKind[]).map((k) => <button key={k} type="button" className={`seg__item${f.kind === k ? " is-active" : ""}`} onClick={() => setF({ ...f, kind: k })}>{BUSINESS_KIND[k]}</button>)}</div></div>
              {([["name", "업체 이름", ""], ["ownerEmail", "담당자 메일(이 메일로 로그인)", "owner@example.com"]] as const).map(([k, l, ph]) => (
                <div key={k} className="field"><label className="field-label">{l}</label><input className="input" placeholder={ph} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />{errs[k] && <p className="field-error">{errs[k]}</p>}</div>
              ))}
              <div className="field"><label className="field-label" htmlFor="b-phone">전화 <em>필수</em></label><PhoneInput id="b-phone" value={f.phone} onChange={(phone) => setF({ ...f, phone })} />{errs.phone && <p className="field-error">{errs.phone}</p>}</div>
              <AddressField idPrefix="b" value={f} onChange={(x) => setF((y) => (y ? { ...y, postcode: x.postcode, address: x.address, addressDetail: x.addressDetail } : y))} errors={errs} />
              <div className="field"><label className="field-label" htmlFor="b-hours">영업시간</label><input id="b-hours" className="input" placeholder="예: 평일 10:00~19:00, 일요일 휴무" value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></div>
              <button type="button" className={`chip${f.active ? " is-active" : ""}`} onClick={() => setF({ ...f, active: !f.active })}>{f.active ? "✓ 예약 받는 중" : "예약 중지"}</button>
              {errs.form && <p className="field-error">{errs.form}</p>}
            </div>
            <div className="sheet__actions"><button type="button" className="btn btn--ghost" onClick={() => setF(null)}>취소</button><button type="button" className="btn btn--primary" onClick={save}>저장</button></div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------- 댓글 ---------- */
function CommentsTab() {
  const { items, setItems } = useAdminList<Comment>("/api/admin/comments", "comments");
  const [only, setOnly] = useState(true);
  const reload = async () => { const d = await fetch("/api/admin/comments", { cache: "no-store" }).then((r) => r.json()); setItems(d.comments ?? []); };
  const waiting = (items ?? []).filter((c) => c.waiting);
  const list = only ? waiting : (items ?? []);
  return (
    <>
      <div className="chips">
        <button type="button" className={`chip${only ? " is-active" : ""}`} onClick={() => setOnly(true)}>답글 기다림 {waiting.length}</button>
        <button type="button" className={`chip${only ? "" : " is-active"}`} onClick={() => setOnly(false)}>전체 {(items ?? []).length}</button>
      </div>
      {items == null ? <div className="empty">불러오는 중…</div> : list.length === 0 ? <div className="card empty">{only ? "답글을 기다리는 댓글이 없어요." : "아직 댓글이 없어요."}</div>
        : list.map((c) => (
          <div key={c.id} className="card cmt-card">
            <Link href={`/shop/p/${c.productId}#comments`} className="link">{c.productName ?? "지워진 상품"}</Link>
            <ul className="cmt-list"><CommentThread c={c} reload={reload} /></ul>
          </div>
        ))}
    </>
  );
}

/* ---------- 운영자 ---------- */
function AdminsTab() {
  const { items, reload } = useAdminList<{ email: string; addedBy: string }>("/api/admin/admins", "admins");
  const [email, setEmail] = useState("");
  const [err, setErr] = useState("");
  async function add() {
    setErr("");
    try { await send("/api/admin/admins", "POST", { email }); setEmail(""); reload(); } catch (e) { setErr(errOf(e).email ?? "추가하지 못했어요."); }
  }
  async function remove(e: string) {
    setErr("");
    try { await send(`/api/admin/admins?email=${encodeURIComponent(e)}`, "DELETE"); reload(); } catch (x) { setErr(errOf(x).email ?? "지우지 못했어요."); }
  }
  return (
    <>
      <div className="admin-bar"><input className="input" type="email" placeholder="운영자로 추가할 메일" value={email} onChange={(e) => setEmail(e.target.value)} /><button type="button" className="btn btn--primary btn--sm" onClick={add}>추가</button></div>
      {err && <p className="field-error">{err}</p>}
      <div className="list">{(items ?? []).map((a) => (
        <div key={a.email} className="list-item"><span className="ico ico--lav"><Icon name="shield" size={16} /></span><div className="grow"><b>{a.email}</b></div>
          <ConfirmButton label="빼기" confirm="운영자에서 뺄까요?" onYes={() => remove(a.email)} /></div>
      ))}</div>
      <div className="notice"><Icon name="info" size={16} /><span>운영자는 상품·주문·업체·운영자를 관리할 수 있어요. 추가한 메일로 로그인하면 내 정보에 ‘운영자 화면’이 보여요.</span></div>
    </>
  );
}

export default function AdminView() {
  const { user, loading } = useSession();
  const sp = useSearchParams();
  const [tab, setTab] = useState<Tab>((sp.get("tab") as Tab) || "products");
  if (loading) return <div className="empty">불러오는 중…</div>;
  if (!user) return <NeedLogin next="/admin" title="운영자 로그인이 필요해요" />;
  if (!user.admin) return <div className="card empty">운영자만 볼 수 있는 화면이에요. <Link href="/" className="link">홈으로</Link></div>;
  return (
    <>
      <div className="tabs admin-tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={`tab${tab === k ? " is-active" : ""}`} onClick={() => setTab(k)}>{l}</button>)}</div>
      <div style={{ marginTop: 14 }}>
        {tab === "products" && <ProductsTab />}
        {tab === "orders" && <OrdersTab />}
        {tab === "comments" && <CommentsTab />}
        {tab === "businesses" && <BusinessesTab />}
        {tab === "admins" && <AdminsTab />}
      </div>
    </>
  );
}
