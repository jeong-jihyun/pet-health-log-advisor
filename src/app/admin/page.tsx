import { Suspense } from "react";
import AdminView from "@/components/AdminView";
export const metadata = { title: "운영자 — PAWNOTE Care" };
export default function Page() {
  return (<><div className="eyebrow">ADMIN</div><h1 className="headline">운영자 화면</h1><Suspense fallback={<div className="empty">불러오는 중…</div>}><AdminView /></Suspense></>);
}
