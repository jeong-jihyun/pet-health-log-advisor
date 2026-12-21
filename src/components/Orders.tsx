"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import { useSession } from "@/lib/session";
import { NeedLogin } from "./LoginGate";
import { cancellable, ORDER_STATUS, type Order } from "@/lib/shop";
import { fullAddress } from "@/lib/format";
import { won } from "@/lib/products";

export function OrderCard({ o, children }: { o: Order; children?: React.ReactNode }) {
  return (
    <div className="card order">
      <div className="order__head">
        <div><b>{o.code}</b><div className="muted">{o.createdAt.slice(0, 16).replace("T", " ")}{o.userName || o.userEmail ? ` · ${o.userName ?? ""} ${o.userEmail ?? ""}` : ""}</div></div>
        <span className={`badge badge--o-${o.status}`}>{ORDER_STATUS[o.status]}</span>
      </div>
      <ul className="order__items">{o.items.map((i) => <li key={i.productId}><span>{i.name}{i.spec ? ` (${i.spec})` : ""} × {i.qty}</span><span>{won(i.price * i.qty)}</span></li>)}</ul>
      <div className="order__sum"><span>배송비 {won(o.shippingFee)}</span><b>합계 {won(o.total)}</b></div>
      <div className="muted order__addr">{o.recipient} · {o.phone}<br />{fullAddress(o)}{o.memo ? ` (${o.memo})` : ""}</div>
      {children}
    </div>
  );
}

export default function Orders() {
  const { user, loading } = useSession();
  const [list, setList] = useState<Order[] | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!user) return;
    fetch("/api/orders", { cache: "no-store" }).then((r) => r.json()).then((d) => setList(d.orders ?? [])).catch(() => setList([]));
  }, [user]);
  async function cancel(o: Order) {
    setMsg("");
    const r = await fetch(`/api/orders/${o.id}/cancel`, { method: "POST" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(d.message ?? "취소하지 못했어요."); return; }
    setList((xs) => (xs ?? []).map((x) => (x.id === o.id ? d.order : x)));
  }
  if (!loading && !user) return <NeedLogin next="/orders" title="로그인하면 주문 내역을 볼 수 있어요" />;
  return (
    <div className="narrow">
      {msg && <div className="notice notice--warn"><Icon name="alert" size={16} /><span>{msg}</span></div>}
      {list == null ? <div className="empty">불러오는 중…</div> : list.length === 0
        ? <div className="card empty">아직 주문이 없어요. <Link href="/shop" className="link">쇼핑하러 가기</Link></div>
        : list.map((o) => (
          <OrderCard key={o.id} o={o}>
            {cancellable(o.status) && <ConfirmButton label="주문 취소" confirm="이 주문을 취소할까요? 결제도 함께 취소돼요." onYes={() => cancel(o)} />}
          </OrderCard>
        ))}
      <div className="notice"><Icon name="info" size={16} /><span>배송이 시작되기 전까지 직접 취소할 수 있어요. 지금은 결제 시험 모드라 실제 돈이 나가지 않아요.</span></div>
    </div>
  );
}

/** 한 번 더 묻는 버튼(브라우저 확인 창 대신) */
export function ConfirmButton({ label, confirm, onYes, danger = true }: { label: string; confirm: string; onYes: () => void; danger?: boolean }) {
  const [ask, setAsk] = useState(false);
  if (!ask) return <button type="button" className={`btn ${danger ? "btn--ghost" : "btn--primary"} btn--sm`} onClick={() => setAsk(true)}>{label}</button>;
  return (
    <div className="confirm-row"><span>{confirm}</span>
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAsk(false)}>아니요</button>
      <button type="button" className={`btn ${danger ? "btn--danger" : "btn--primary"} btn--sm`} onClick={() => { setAsk(false); onYes(); }}>네</button>
    </div>
  );
}
