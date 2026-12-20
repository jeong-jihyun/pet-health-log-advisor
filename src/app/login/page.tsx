import { Suspense } from "react";
import LoginPanel from "@/components/LoginPanel";

export const metadata = { title: "로그인 — PAWNOTE Care" };

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="empty">불러오는 중…</div>}>
      <LoginPanel />
    </Suspense>
  );
}
