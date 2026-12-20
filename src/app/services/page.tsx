import Link from "next/link";
import Icon from "@/components/Icon";

export const metadata = { title: "서비스 — PAWNOTE Care" };

const SERVICES = [
  { href: "/bookings", icon: "stetho", tone: "sage", title: "동물병원 진료", desc: "진료 일정 신청과 방문 기록" },
  { href: "/bookings", icon: "scissors", tone: "blue", title: "그루밍", desc: "목욕·미용 일정 관리" },
  { href: "/pets/buddy", icon: "note", tone: "lav", title: "건강 기록", desc: "체중·컨디션 변화 기록" },
  { href: "/bookings", icon: "syringe", tone: "sand", title: "예방접종", desc: "접종 이력과 다음 접종일" },
];

export default function ServicesPage() {
  return (
    <>
      <div className="eyebrow">CARE & WELLNESS</div>
      <h1 className="headline">무엇이든 편하게<br /><span>돌봐 드릴게요.</span></h1>
      <div className="service-grid">
        {SERVICES.map((s) => (
          <Link key={s.title} href={s.href} className="service-card">
            <span className={`ico ico--${s.tone}`}><Icon name={s.icon} size={20} /></span>
            <b>{s.title}</b>
            <small>{s.desc}</small>
          </Link>
        ))}
      </div>
      <div className="notice">
        <Icon name="info" size={16} />
        <span>실제 병원·미용 업체의 예약 가능 시간이나 제휴 여부는 표시하지 않아요. 예약 신청은 업체에 전송되지 않는 모의 기능입니다.</span>
      </div>
    </>
  );
}
