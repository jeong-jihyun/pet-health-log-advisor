"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { useSession } from "@/lib/session";

const NAV = [
  { href: "/", label: "홈", icon: "home" },
  { href: "/services", label: "서비스", icon: "heart" },
  { href: "/shop", label: "쇼핑", icon: "bag" },
  { href: "/bookings", label: "예약", icon: "calendar" },
  { href: "/profile", label: "내 정보", icon: "user" },
];

function isActive(path: string, href: string) {
  if (href === "/") return path === "/";
  if (href === "/profile") return path.startsWith("/profile") || path.startsWith("/pets") || path.startsWith("/login");
  return path.startsWith(href);
}

// 주소에 따라 바뀌는 부분(현재 메뉴 표시)은 Suspense 안에서 그립니다
function NavItems({ cls, size, path = "" }: { cls: string; size: number; path?: string }) {
  return (
    <>
      {NAV.map((n) => (
        <Link key={n.href} href={n.href} className={`${cls}${path && isActive(path, n.href) ? " is-active" : ""}`}>
          <Icon name={n.icon} size={size} />
          <span>{n.label}</span>
        </Link>
      ))}
    </>
  );
}
function ActiveNav(props: { cls: string; size: number }) {
  return <NavItems {...props} path={usePathname() ?? "/"} />;
}
function Nav(props: { cls: string; size: number }) {
  return <Suspense fallback={<NavItems {...props} />}><ActiveNav {...props} /></Suspense>;
}

function LoginLink() {
  const path = usePathname() ?? "/";
  return <Link href={`/login?next=${encodeURIComponent(path)}`} className="btn btn--primary btn--sm">로그인</Link>;
}

/** 알림 종: 읽지 않은 알림 수(1분마다 확인) */
function Bell() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/notifications", { cache: "no-store" }).then((r) => r.json()).then((d) => { if (alive) setN(d.unread ?? 0); }).catch(() => {});
    const t0 = setTimeout(load, 0);
    const t = setInterval(load, 60000);
    return () => { alive = false; clearTimeout(t0); clearInterval(t); };
  }, []);
  return (
    <Link href="/notifications" className="round-btn bell" aria-label={n ? `알림 ${n}개` : "알림"}>
      <Icon name="bell" size={18} />{n > 0 && <span className="bell__dot">{n > 9 ? "9+" : n}</span>}
    </Link>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useSession();
  return (
    <div className="shell">
      <header className="topbar">
        <Link href="/" className="brand" aria-label="PAWNOTE Care 홈">
          PAWNOTE <em>CARE</em>
        </Link>
        <div className="topbar__actions">
          <Link href="/pets" className="round-btn" aria-label="내 반려동물"><Icon name="paw" size={18} /></Link>
          {!loading && !user ? (
            <Suspense fallback={<Link href="/login" className="btn btn--primary btn--sm">로그인</Link>}><LoginLink /></Suspense>
          ) : (
            <>
              {user && <Bell />}
              <Link href="/profile" className="round-btn" aria-label="내 정보"><Icon name="user" size={18} /></Link>
            </>
          )}
        </div>
      </header>

      <nav className="sidenav" aria-label="주요 메뉴">
        <Nav cls="sidenav__item" size={20} />
        <p className="sidenav__note">진단·처방을 대신하지 않는 보호자용 기록 서비스입니다.</p>
      </nav>

      <main className="content">{children}</main>

      <nav className="tabbar" aria-label="하단 메뉴">
        <Nav cls="tabbar__item" size={22} />
      </nav>
    </div>
  );
}
