"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { won } from "@/lib/products";
import { fullAddress } from "@/lib/format";
import type { Order } from "@/lib/shop";
import { useSession } from "@/lib/session";
import { NeedLogin } from "./LoginGate";

type Selected = { method?: string; easyPay?: { provider?: string }; card?: { cardCompany?: string } } | null;
type MethodWidget = { on: (e: "paymentMethodSelect", cb: (m: Selected) => void) => void; destroy: () => Promise<void> };
type Widgets = {
  setAmount: (a: { currency: "KRW"; value: number }) => Promise<void>;
  renderPaymentMethods: (o: { selector: string; variantKey?: string }) => Promise<MethodWidget>;
  renderAgreement: (o: { selector: string; variantKey?: string }) => Promise<{ destroy: () => Promise<void> }>;
  requestPayment: (o: Record<string, unknown>) => Promise<void>;
};
type TossFn = (key: string) => { widgets: (o: { customerKey: string }) => Widgets };
type PayData = { order: Order; orderName: string; customerKey: string };

function loadToss(): Promise<TossFn> {
  const w = window as unknown as { TossPayments?: TossFn };
  if (w.TossPayments) return Promise.resolve(w.TossPayments);
  return new Promise((ok, no) => {
    const sc = document.createElement("script");
    sc.src = "https://js.tosspayments.com/v2/standard";
    sc.onload = () => (w.TossPayments ? ok(w.TossPayments) : no(new Error("결제 화면을 불러오지 못했어요.")));
    sc.onerror = () => { sc.remove(); no(new Error("결제 화면을 불러오지 못했어요. 인터넷 연결이나 광고 차단 앱을 확인해 주세요.")); };
    document.head.appendChild(sc);
  });
}
const slow = <T,>(p: Promise<T>) => Promise.race([p, new Promise<T>((_, no) => setTimeout(() => no(new Error("결제 수단을 불러오는 데 너무 오래 걸려요.")), 20000))]);

/**
 * 결제 화면(한 페이지 전체 사용). 예전에는 장바구니 창 안에 넣었는데, 폰에서 창 속 결제 틀이
 * 잘 눌리지 않을 수 있어 별도 페이지로 옮겼다. 새로고침해도 주문 번호로 이어서 결제한다.
 */
export default function TossWidget({ clientKey }: { clientKey: string }) {
  const code = useSearchParams().get("order") ?? "";
  const { user, loading } = useSession();
  const widgets = useRef<Widgets | null>(null);
  const [data, setData] = useState<PayData | null>(null);
  const [picked, setPicked] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tryNo, setTryNo] = useState(0);

  useEffect(() => {
    if (!user) return;
    let live = true;
    const made: { destroy: () => Promise<void> }[] = [];
    (async () => {
      try {
        const r = await fetch(`/api/orders/pending?code=${encodeURIComponent(code)}`, { cache: "no-store" });
        const d = await r.json().catch(() => ({}));
        if (!live) return;
        if (!r.ok) throw new Error(d.message ?? "주문을 불러오지 못했어요.");
        setData(d as PayData);
        const Toss = await slow(loadToss());
        if (!live) return;
        const w = Toss(clientKey).widgets({ customerKey: d.customerKey });
        await w.setAmount({ currency: "KRW", value: d.order.total });
        if (!live) return;
        const m = await slow(w.renderPaymentMethods({ selector: "#toss-methods", variantKey: "DEFAULT" }));
        made.push(m);
        if (!live) { void m.destroy().catch(() => {}); return; }
        m.on("paymentMethodSelect", (s) => { setErr(""); setPicked([s?.easyPay?.provider ?? s?.method, s?.card?.cardCompany].filter(Boolean).join(" · ")); });
        const a = await slow(w.renderAgreement({ selector: "#toss-agreement", variantKey: "AGREEMENT" }));
        made.push(a);
        if (!live) { void a.destroy().catch(() => {}); return; }
        widgets.current = w;
        setReady(true);
      } catch (e) { if (live) setErr((e as { message?: string }).message ?? "결제 화면을 열지 못했어요."); }
    })();
    // 결제 틀은 한 페이지에 하나만 둘 수 있어, 나갈 때 꼭 치운다
    return () => { live = false; widgets.current = null; made.forEach((x) => void x.destroy().catch(() => {})); };
  }, [user, code, clientKey, tryNo]);

  async function pay() {
    if (!widgets.current || !data) return;
    setBusy(true); setErr("");
    try {
      await widgets.current.requestPayment({
        orderId: data.order.code, orderName: data.orderName,
        successUrl: location.origin + "/shop/pay/success", failUrl: location.origin + "/shop/pay/fail",
        customerEmail: user?.email ?? undefined, customerName: data.order.recipient,
      });
    } catch (e) {
      const er = e as { code?: string; message?: string };
      setErr(er.code === "USER_CANCEL" || er.code === "PAY_PROCESS_CANCELED" ? "결제를 취소했어요. 다시 누르면 이어서 결제할 수 있어요." : er.message ?? "결제를 시작하지 못했어요.");
    } finally { setBusy(false); }
  }

  if (!loading && !user) return <NeedLogin next={`/shop/pay?order=${code}`} title="로그인하면 이어서 결제할 수 있어요" />;
  const o = data?.order;
  return (
    <div className="pay">
      {o && (
        <div className="card order">
          <ul className="order__items">{o.items.map((i) => <li key={i.productId}><span>{i.name}{i.spec ? ` (${i.spec})` : ""} × {i.qty}</span><span>{won(i.price * i.qty)}</span></li>)}</ul>
          <div className="order__sum"><span>배송비 {won(o.shippingFee)}</span><b>합계 {won(o.total)}</b></div>
          <div className="muted order__addr">{o.recipient} · {o.phone}<br />{fullAddress(o)}</div>
        </div>
      )}
      {!ready && !err && <div className="empty">결제 수단을 불러오는 중…</div>}
      <div key={tryNo} className="pay__widget"><div id="toss-methods" /><div id="toss-agreement" /></div>
      {picked && <p className="muted" role="status">고른 결제 수단: <b>{picked}</b></p>}
      <div className="notice"><span>토스페이먼츠 <b>시험 모드</b>예요. 실제로 돈이 나가지 않아요.</span></div>
      {err && <div className="notice notice--warn" role="alert"><span>{err}{!ready && data && <> <button type="button" className="link pay__retry" onClick={() => { setErr(""); setTryNo((n) => n + 1); }}>다시 불러오기</button></>}</span></div>}
      <div className="pay__actions">
        <Link href="/shop?cart=1" className="btn btn--ghost">장바구니로</Link>
        <button type="button" className="btn btn--primary" disabled={!ready || busy} onClick={pay}>{busy ? "결제 여는 중…" : `${o ? won(o.total) : ""} 결제하기`}</button>
      </div>
    </div>
  );
}
