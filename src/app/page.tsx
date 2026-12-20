import Link from "next/link";
import Icon from "@/components/Icon";
import HomePets, { Greeting } from "@/components/HomePets";
import BookingRow from "@/components/BookingRow";
import { bookings, PRODUCT_CATS } from "@/lib/demo";

const QUICK = [
  { href: "/services", label: "병원 케어", icon: "stetho", tone: "sage" },
  { href: "/services", label: "그루밍", icon: "scissors", tone: "blue" },
  { href: "/shop", label: "펫 쇼핑", icon: "bag", tone: "sand" },
  { href: "/pets", label: "건강 기록", icon: "note", tone: "lav" },
];

export default function Home() {
  const upcoming = bookings.filter((b) => b.status !== "done").slice(0, 3);
  return (
    <>
      <Greeting />
      <h1 className="headline">오늘도 우리 아이와<br /><span>건강한 하루</span> 보내세요.</h1>

      <div className="home-grid">
        <div>
          <section className="hero" aria-label="서비스 소개">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/illust/hero.webp" alt="햇살 드는 방에 앉아 웃는 골든 리트리버" className="hero__img" />
            <div className="hero__copy">
              <small>HAPPY PETS, BRIGHTER LIVES</small>
              <h2>건강한 일상을<br />기록으로 지켜요</h2>
              <p>체중·컨디션 기록부터 병원 일정까지 한곳에서 관리해요.</p>
              <Link href="/services" className="btn btn--primary btn--sm">서비스 둘러보기 <Icon name="chevron" size={16} /></Link>
            </div>
          </section>

          <HomePets />

          <div className="section-head"><h2>무엇을 도와드릴까요?</h2></div>
          <div className="quick-grid">
            {QUICK.map((q) => (
              <Link key={q.label} href={q.href} className="quick">
                <span className={`ico ico--${q.tone}`}><Icon name={q.icon} size={20} /></span>
                {q.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="section-head">
            <h2>다가오는 일정</h2>
            <Link href="/bookings" className="link">전체 보기 <Icon name="chevron" size={14} /></Link>
          </div>
          {upcoming.map((b) => <BookingRow key={b.id} b={b} />)}

          <div className="section-head">
            <h2>인기 카테고리</h2>
            <Link href="/shop" className="link">쇼핑 <Icon name="chevron" size={14} /></Link>
          </div>
          <div className="quick-grid">
            {PRODUCT_CATS.map((c, i) => (
              <Link key={c.id} href={`/shop?cat=${c.id}`} className="quick">
                <span className={`ico ico--${["sage", "blue", "lav", "sand"][i]}`}><Icon name={["bowl", "heart", "scissors", "bag"][i]} size={20} /></span>
                {c.label}
              </Link>
            ))}
          </div>

          <div className="notice">
            <Icon name="info" size={16} />
            <span>일정은 아직 예시예요. 일정 등록과 알림은 4단계에서 연결됩니다.</span>
          </div>
        </div>
      </div>
    </>
  );
}
