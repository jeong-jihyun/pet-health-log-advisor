"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import { ConfirmButton } from "./Orders";
import { useSession } from "@/lib/session";
import { send, useClientFlag } from "@/lib/care-client";
import { useRouter } from "next/navigation";

/** 역할별 바로가기(내 주문·알림, 운영자·업체 화면) */
export function RoleLinks() {
  const { user } = useSession();
  if (!user) return null;
  const rows: [string, string, string, string, string][] = [
    ["/orders", "bag", "sand", "내 주문", "주문·배송 상태, 취소"],
    ["/shop?wish=1", "heart", "rose", "찜한 상품", "가격 인하·재입고 소식을 알려 드려요"],
    ["/notifications", "bell", "blue", "알림함", "예약·주문·접종 예정일·찜한 상품 소식"],
  ];
  if (user.partner) rows.push(["/partner", "stetho", "sage", "업체 화면", "들어온 예약 신청 확정·거절"]);
  if (user.admin) rows.push(["/admin", "shield", "lav", "운영자 화면", "상품·주문·업체·운영자 관리"]);
  return (
    <div className="menu" style={{ margin: "12px 0" }}>
      {rows.map(([href, icon, tone, title, desc]) => (
        <Link key={href} href={href} className="menu__row">
          <span className={`ico ico--${tone}`}><Icon name={icon} size={18} /></span>
          <div className="grow"><b>{title}</b><div className="muted ellipsis">{desc}</div></div>
          <Icon name="chevron" size={18} className="chev" />
        </Link>
      ))}
    </div>
  );
}

function b64ToBytes(b64: string) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/** 알림 설정(메일·휴대폰 알림), 내 기록 내려받기, 회원 탈퇴 */
export function AccountSettings() {
  const { user, reload } = useSession();
  const router = useRouter();
  const [mailPick, setMail] = useState<boolean | null>(null);
  const mail = mailPick ?? user?.notifyMail !== false;
  const [wishPick, setWish] = useState<boolean | null>(null);
  const wish = wishPick ?? user?.notifyWish !== false;
  const supported = useClientFlag(() => "serviceWorker" in navigator && "PushManager" in window);
  const [pushState, setPush] = useState<"unknown" | "on" | "off">("unknown");
  const push = supported ? pushState : "unsupported";
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker.getRegistration("/sw.js").then((r) => r?.pushManager.getSubscription()).then((s) => setPush(s ? "on" : "off")).catch(() => setPush("off"));
  }, [supported]);
  if (!user) return null;

  async function toggleMail() { const v = !mail; setMail(v); await send("/api/me", "PATCH", { notifyMail: v }).catch(() => setMail(!v)); }
  async function toggleWish() { const v = !wish; setWish(v); await send("/api/me", "PATCH", { notifyWish: v }).catch(() => setWish(!v)); }
  async function togglePush() {
    setMsg("");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      if (push === "on") {
        const s = await reg.pushManager.getSubscription();
        if (s) { await send("/api/push", "DELETE", { endpoint: s.endpoint }); await s.unsubscribe(); }
        setPush("off"); return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setMsg("휴대폰 설정에서 이 사이트의 알림을 허용해 주세요."); return; }
      const { key } = await fetch("/api/push").then((r) => r.json());
      if (!key) { setMsg("휴대폰 알림 준비가 아직 안 됐어요."); return; }
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
      await send("/api/push", "POST", s.toJSON());
      setPush("on");
    } catch { setMsg("휴대폰 알림을 켜지 못했어요. 아이폰은 Safari 공유 → '홈 화면에 추가' 후 그 아이콘으로 열어야 켤 수 있어요."); }
  }
  async function leave() {
    await send("/api/me", "DELETE").catch(() => {});
    await reload();
    router.push("/");
  }
  return (
    <>
      <div className="section-head" id="notify"><h2>알림 설정</h2></div>
      <div className="menu">
        <button type="button" className="menu__row" onClick={toggleMail}>
          <span className="ico ico--blue"><Icon name="note" size={18} /></span>
          <div className="grow"><b>메일 알림</b><div className="muted ellipsis">{user.email ?? "메일 주소 없음"}</div></div>
          <span className={`switch${mail ? " is-on" : ""}`} aria-hidden />
        </button>
        <button type="button" className="menu__row" onClick={togglePush} disabled={push === "unsupported"}>
          <span className="ico ico--sage"><Icon name="bell" size={18} /></span>
          <div className="grow"><b>휴대폰 알림(웹 푸시)</b><div className="muted ellipsis">{push === "unsupported" ? "이 브라우저는 지원하지 않아요" : "예약 결과·주문·접종 예정일"}</div></div>
          <span className={`switch${push === "on" ? " is-on" : ""}`} aria-hidden />
        </button>
        <button type="button" className="menu__row" onClick={toggleWish} aria-pressed={wish}>
          <span className="ico ico--rose"><Icon name="heart" size={18} /></span>
          <div className="grow"><b>찜한 상품 소식</b><div className="muted ellipsis">가격 인하·재입고·품절 임박</div></div>
          <span className={`switch${wish ? " is-on" : ""}`} aria-hidden />
        </button>
      </div>
      {msg && <div className="notice notice--warn"><Icon name="alert" size={16} /><span>{msg}</span></div>}
      <div className="section-head"><h2>내 기록</h2></div>
      <div className="menu">
        <a href="/api/me/export" className="menu__row" download>
          <span className="ico ico--sand"><Icon name="note" size={18} /></span>
          <div className="grow"><b>내 기록 내려받기</b><div className="muted ellipsis">반려동물·건강 기록·일정·주문을 파일 하나로</div></div>
          <Icon name="chevron" size={18} className="chev" />
        </a>
      </div>
      <div className="leave"><ConfirmButton label="회원 탈퇴" confirm="모든 기록과 사진이 지워지고 되돌릴 수 없어요. 탈퇴할까요?" onYes={leave} /></div>
    </>
  );
}
