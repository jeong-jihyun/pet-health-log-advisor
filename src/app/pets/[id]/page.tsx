import { Suspense } from "react";
import PetDetail from "@/components/PetDetail";

export default function PetDetailPage() {
  return <Suspense fallback={<div className="empty">불러오는 중…</div>}><PetDetail /></Suspense>;
}
