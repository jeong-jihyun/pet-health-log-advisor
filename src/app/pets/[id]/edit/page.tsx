import { Suspense } from "react";
import PetEdit from "@/components/PetEdit";

export default function EditPetPage() {
  return <Suspense fallback={<div className="empty">불러오는 중…</div>}><PetEdit /></Suspense>;
}
