"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "./Icon";
import { won } from "@/lib/products";

/** 결제창에서 돌아온 뒤: 성공이면 서버에서 결제 승인, 실패면 사유 표시 */
export function PaySuccess() {
  const q = useSearchParams();
  const [state, setState] = useState<"wait" | "ok" | "fail">("wait");
  const [msg, setMsg] = useState("");
  const [total, setTotal] = useState(0);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return; once.current = true;
    fetch("/api/orders/confirm", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentKey: q.get("paymentKey"), orderId: q.get("orderId"), amount: Number(q.get("amount")) }) })
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (r.ok) { setTotal(d.order?.total ?? 0); setState("ok"); } else { setMsg(d.message ?? "결제를 확인하지 못했어요."); setState("fail"); } })
      .catch(() => { setMsg("인터넷 연결을 확인해 주세요."); setState("fail"); });
  }, [q]);
  if (state === "wait") return <div className="card empty">결제를 확인하고 있어요…</div>;
  if (state === "fail") return <PayFailBox message={msg} />;
  return (
    <div className="card empty">
      <span className="ico ico--sage" style={{ margin: "0 auto 10px" }}><Icon name="shield" size={20} /></span>
      <b style={{ display: "block", color: "var(--ink)" }}>주문이 완료됐어요 ({won(total)})</b>
      주문 상태는 ‘내 주문’과 알림으로 알려 드려요.
      <div style={{ marginTop: 14, display: "flex", gap: 8, justifyContent: "center" }}>
        <Link href="/orders" className="btn btn--primary btn--sm">내 주문 보기</Link><Link href="/shop" className="btn btn--ghost btn--sm">계속 쇼핑</Link>
      </div>
    </div>
  );
}

export function PayFail() {
  const q = useSearchParams();
  return <PayFailBox message={q.get("message") ?? "결제가 완료되지 않았어요."} />;
}

function PayFailBox({ message }: { message: string }) {
  return (
    <div className="card empty">
      <span className="ico ico--rose" style={{ margin: "0 auto 10px" }}><Icon name="alert" size={20} /></span>
      <b style={{ display: "block", color: "var(--ink)" }}>결제가 완료되지 않았어요</b>
      {message}<br />장바구니는 그대로 남아 있어요.
      <div style={{ marginTop: 14 }}><Link href="/shop?cart=1" className="btn btn--primary btn--sm">장바구니로 돌아가기</Link></div>
    </div>
  );
}
