import Link from "next/link";
import Icon from "@/components/Icon";

export const metadata = { title: "내 정보 — PAWNOTE Care" };

const MENU = [
  { href: "/pets", icon: "paw", tone: "sand", title: "반려동물 관리", desc: "프로필과 기본 정보" },
  { href: "/pets/buddy", icon: "note", tone: "sage", title: "건강 기록", desc: "체중·컨디션·예방접종" },
  { href: "/bookings", icon: "bell", tone: "blue", title: "알림 설정", desc: "예방접종·케어 알림 (4단계)" },
  { href: "/profile", icon: "shield", tone: "lav", title: "개인정보·이용 안내", desc: "하는 일과 하지 않는 일" },
];

export default function ProfilePage() {
  return (
    <>
      <div className="eyebrow">MY PAWNOTE</div>
      <h1 className="headline">내 정보</h1>
      <div style={{ maxWidth: 640 }}>
        <div className="card row">
          <span className="ico ico--sand" style={{ borderRadius: "50%", width: 52, height: 52 }}><Icon name="user" size={22} /></span>
          <div className="grow">
            <div className="bold">보호자님</div>
            <div className="muted">로그인은 2단계에서 연결됩니다</div>
          </div>
        </div>
        <div className="section-head"><h2>설정과 관리</h2></div>
        <div className="menu">
          {MENU.map((m) => (
            <Link key={m.title} href={m.href} className="menu__row">
              <span className={`ico ico--${m.tone}`}><Icon name={m.icon} size={18} /></span>
              <div className="grow"><b>{m.title}</b><div className="muted ellipsis">{m.desc}</div></div>
              <Icon name="chevron" size={18} className="chev" />
            </Link>
          ))}
        </div>
        <div className="notice">
          <Icon name="shield" size={16} />
          <span>PAWNOTE Care는 보호자가 적은 기록을 정리해 보여 주는 서비스예요. 자동 진단, 약 이름·용량 안내는 하지 않으며, 응급이 의심되면 동물병원에 바로 연락하세요.</span>
        </div>
      </div>
    </>
  );
}
