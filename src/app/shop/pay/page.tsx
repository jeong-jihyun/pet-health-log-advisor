import { Suspense } from "react";
import TossWidget from "@/components/TossWidget";
import { TOSS_CLIENT_KEY } from "@/lib/toss";
export const metadata = { title: "결제 — PAWNOTE Care" };
export default function Page() {
  return (<><h1 className="headline">결제</h1><div className="narrow"><Suspense fallback={<div className="empty">불러오는 중…</div>}><TossWidget clientKey={TOSS_CLIENT_KEY} /></Suspense></div></>);
}
