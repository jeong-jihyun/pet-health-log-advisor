"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import { useSession } from "@/lib/session";
import { NeedLogin } from "./LoginGate";

type N = { id: string; title: string; body: string; link: string; read: boolean; createdAt: string };

export default function Notifications() {
  const { user, loading } = useSession();
  const [list, setList] = useState<N[] | null>(null);
  useEffect(() => {
    if (!user) return;
    fetch("/api/notifications", { cache: "no-store" }).then((r) => r.json()).then((d) => {
      setList(d.notifications ?? []);
      if (d.unread) fetch("/api/notifications", { method: "POST" }).catch(() => {});
    }).catch(() => setList([]));
  }, [user]);
  if (!loading && !user) return <NeedLogin next="/notifications" />;
  return (
    <div className="narrow">
      {list == null ? <div className="empty">불러오는 중…</div> : list.length === 0 ? (
        <div className="card empty">아직 알림이 없어요. 예약 결과, 주문 상태, 접종 예정일, 찜한 상품 소식을 여기로 알려 드려요.</div>
      ) : (
        <div className="list">
          {list.map((n) => (
            <Link key={n.id} href={n.link || "#"} className={`list-item noti${n.read ? "" : " is-new"}`}>
              <span className="ico ico--sand"><Icon name="bell" size={16} /></span>
              <div className="grow"><b>{n.title}</b>{n.body && <div className="muted">{n.body}</div>}<small className="muted">{n.createdAt.slice(0, 16).replace("T", " ")}</small></div>
            </Link>
          ))}
        </div>
      )}
      <div className="notice"><Icon name="info" size={16} /><span>메일·휴대폰 알림은 <Link href="/profile#notify" className="link">내 정보 → 알림 설정</Link>에서 켜고 끌 수 있어요.</span></div>
    </div>
  );
}
