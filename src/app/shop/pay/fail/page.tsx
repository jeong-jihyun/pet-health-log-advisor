import { Suspense } from "react";
import { PayFail } from "@/components/PayResult";
export const metadata = { title: "결제 실패 — PAWNOTE Care" };
export default function Page() {
  return (<><h1 className="headline">결제 실패</h1><div className="narrow"><Suspense fallback={<div className="empty">불러오는 중…</div>}><PayFail /></Suspense></div></>);
}
