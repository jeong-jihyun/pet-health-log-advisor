"use client";
import { useEffect, useRef, useState } from "react";
import { won } from "@/lib/products";

type Widgets = {
  setAmount: (a: { currency: "KRW"; value: number }) => Promise<void>;
  renderPaymentMethods: (o: { selector: string; variantKey?: string }) => Promise<unknown>;
  renderAgreement: (o: { selector: string; variantKey?: string }) => Promise<unknown>;
  requestPayment: (o: Record<string, unknown>) => Promise<void>;
};
type TossFn = (key: string) => { widgets: (o: { customerKey: string }) => Widgets };
export type PayOrder = { code: string; total: number; orderName: string; customerKey: string };

function loadToss(): Promise<TossFn> {
  const w = window as unknown as { TossPayments?: TossFn };
  if (w.TossPayments) return Promise.resolve(w.TossPayments);
  return new Promise((ok, no) => {
    const sc = document.createElement("script");
    sc.src = "https://js.tosspayments.com/v2/standard";
    sc.onload = () => (w.TossPayments ? ok(w.TossPayments) : no(new Error("결제 화면을 불러오지 못했어요.")));
    sc.onerror = () => no(new Error("결제 화면을 불러오지 못했어요."));
    document.head.appendChild(sc);
  });
}

/** 토스페이먼츠 결제위젯(SDK v2): 결제 수단·약관을 그린 뒤 결제하기 → 성공하면 /shop/pay/success 로 이동 */
export default function TossWidget({ clientKey, order, email, name, onBack }: { clientKey: string; order: PayOrder; email?: string | null; name: string; onBack: () => void }) {
  const widgets = useRef<Widgets | null>(null);
  const started = useRef(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (started.current) return; // 위젯은 한 번만 그린다
    started.current = true;
    (async () => {
      try {
        const Toss = await loadToss();
        const w = Toss(clientKey).widgets({ customerKey: order.customerKey });
        await w.setAmount({ currency: "KRW", value: order.total });
        await Promise.all([
          w.renderPaymentMethods({ selector: "#toss-methods", variantKey: "DEFAULT" }),
          w.renderAgreement({ selector: "#toss-agreement", variantKey: "AGREEMENT" }),
        ]);
        widgets.current = w;
        setReady(true);
      } catch (e) { setErr(`결제 화면을 열지 못했어요: ${(e as { message?: string }).message ?? ""}`); }
    })();
  }, [clientKey, order]);

  async function pay() {
    if (!widgets.current) return;
    setBusy(true); setErr("");
    try {
      await widgets.current.requestPayment({
        orderId: order.code, orderName: order.orderName,
        successUrl: location.origin + "/shop/pay/success", failUrl: location.origin + "/shop/pay/fail",
        customerEmail: email ?? undefined, customerName: name,
      });
    } catch (e) {
      const er = e as { code?: string; message?: string };
      setErr(er.code === "USER_CANCEL" || er.code === "PAY_PROCESS_CANCELED" ? "결제를 취소했어요. 다시 누르면 이어서 결제할 수 있어요." : er.message ?? "결제를 시작하지 못했어요.");
    } finally { setBusy(false); }
  }

  return (
    <>
      <div className="sheet__body">
        {!ready && !err && <div className="empty">결제 화면을 불러오는 중…</div>}
        <div id="toss-methods" />
        <div id="toss-agreement" />
        <div className="notice"><span>토스페이먼츠 <b>시험 모드</b>예요. 실제로 돈이 나가지 않아요.</span></div>
        {err && <p className="field-error">{err}</p>}
      </div>
      <div className="sheet__actions">
        <button type="button" className="btn btn--ghost" onClick={onBack}>뒤로</button>
        <button type="button" className="btn btn--primary" disabled={!ready || busy} onClick={pay}>{busy ? "결제 여는 중…" : `${won(order.total)} 결제하기`}</button>
      </div>
    </>
  );
}
