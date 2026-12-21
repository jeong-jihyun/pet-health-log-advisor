import Link from "next/link";
import Icon from "@/components/Icon";
import AccountCard from "@/components/AccountCard";
import SampleDataCard from "@/components/SampleDataCard";
import { AccountSettings, RoleLinks } from "@/components/AccountTools";

export const metadata = { title: "내 정보 — PAWNOTE Care" };

const MENU = [
  { href: "/pets", icon: "paw", tone: "sand", title: "반려동물 관리", desc: "프로필과 기본 정보" },
  { href: "/pets", icon: "note", tone: "sage", title: "건강 기록", desc: "체중·컨디션·예방접종" },
  { href: "/bookings", icon: "bell", tone: "blue", title: "예약·일정", desc: "업체 예약 신청과 내 일정" },
  { href: "/privacy", icon: "shield", tone: "lav", title: "개인정보·이용 안내", desc: "하는 일과 하지 않는 일" },
];

export default function ProfilePage() {
  return (
    <>
      <div className="eyebrow">MY PAWNOTE</div>
      <h1 className="headline">내 정보</h1>
      <div className="narrow">
        <AccountCard />
        <RoleLinks />
        <SampleDataCard />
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
        <AccountSettings />
      </div>
    </>
  );
}
