import Link from "next/link";
import Icon from "@/components/Icon";

export const metadata = { title: "서비스 — PAWNOTE Care" };

const SERVICES = [
  { href: "/bookings?new=vet", icon: "stetho", tone: "sage", title: "동물병원 진료", desc: "등록된 병원에 진료 예약 신청" },
  { href: "/bookings?new=grooming", icon: "scissors", tone: "blue", title: "그루밍", desc: "미용실에 목욕·미용 예약 신청" },
  { href: "/pets?tab=health", icon: "note", tone: "lav", title: "건강 기록", desc: "체중·컨디션 변화 기록" },
  { href: "/pets?tab=health", icon: "syringe", tone: "sand", title: "예방접종", desc: "접종 기록과 다음 접종일 알림" },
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
        <span>등록된 병원·미용실을 고르면 예약 신청이 업체로 전달되고, 확정·거절·시간 제안은 알림으로 알려 드려요.</span>
      </div>
    </>
  );
}
