"use client";
import Link from "next/link";
import Icon from "./Icon";
import { useSession } from "@/lib/session";

/** 로그인 전에는 안내만 보여 주는 칸 */
export function DemoBanner({ next = "/" }: { next?: string }) {
  const { isDemo } = useSession();
  if (!isDemo) return null;
  return (
    <div className="demo-banner">
      <Icon name="info" size={16} />
      <span className="grow">지금은 예시 화면이에요. 로그인하면 우리 아이 프로필을 직접 등록할 수 있어요.</span>
      <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn btn--primary btn--sm">로그인</Link>
    </div>
  );
}

export function NeedLogin({ next, title = "로그인이 필요해요" }: { next: string; title?: string }) {
  return (
    <div className="card empty">
      <span className="ico ico--sand" style={{ margin: "0 auto 10px" }}><Icon name="user" size={20} /></span>
      <b style={{ display: "block", color: "var(--ink)", marginBottom: 4 }}>{title}</b>
      우리 아이 기록은 로그인한 보호자만 볼 수 있어요.
      <div style={{ marginTop: 14 }}><Link href={`/login?next=${encodeURIComponent(next)}`} className="btn btn--primary btn--sm">로그인하러 가기</Link></div>
    </div>
  );
}
