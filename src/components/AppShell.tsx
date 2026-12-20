"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";

const NAV = [
  { href: "/", label: "홈", icon: "home" },
  { href: "/services", label: "서비스", icon: "heart" },
  { href: "/shop", label: "쇼핑", icon: "bag" },
  { href: "/bookings", label: "예약", icon: "calendar" },
  { href: "/profile", label: "내 정보", icon: "user" },
];

function isActive(path: string, href: string) {
  if (href === "/") return path === "/";
  if (href === "/profile") return path.startsWith("/profile") || path.startsWith("/pets");
  return path.startsWith(href);
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "/";
  return (
    <div className="shell">
      <header className="topbar">
        <Link href="/" className="brand" aria-label="PAWNOTE Care 홈">
          PAWNOTE <em>CARE</em>
        </Link>
        <div className="topbar__actions">
          <Link href="/pets" className="round-btn" aria-label="내 반려동물">
            <Icon name="paw" size={18} />
          </Link>
          <button className="round-btn" type="button" aria-label="알림(준비 중)" title="알림은 4단계에서 연결됩니다">
            <Icon name="bell" size={18} />
          </button>
        </div>
      </header>

      <nav className="sidenav" aria-label="주요 메뉴">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`sidenav__item${isActive(path, n.href) ? " is-active" : ""}`}>
            <Icon name={n.icon} size={20} />
            <span>{n.label}</span>
          </Link>
        ))}
        <p className="sidenav__note">진단·처방을 대신하지 않는 보호자용 기록 서비스입니다.</p>
      </nav>

      <main className="content">{children}</main>

      <nav className="tabbar" aria-label="하단 메뉴">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`tabbar__item${isActive(path, n.href) ? " is-active" : ""}`}>
            <Icon name={n.icon} size={22} />
            <span>{n.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
