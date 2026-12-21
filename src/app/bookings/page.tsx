import Icon from "@/components/Icon";
import BookingRow from "@/components/BookingRow";
import { bookings } from "@/lib/demo";

export const metadata = { title: "예약·일정 — PAWNOTE Care" };

export default function BookingsPage() {
  return (
    <>
      <div className="eyebrow">YOUR PET&apos;S SCHEDULE</div>
      <h1 className="headline">예약과<br /><span>케어 일정</span></h1>
      <div className="narrow">
        <button type="button" className="btn btn--primary btn--block" disabled title="5단계에서 연결됩니다">
          <Icon name="plus" size={18} /> 예약 신청하기
        </button>
        <div className="section-head"><h2>다가오는 일정</h2><span className="muted">{bookings.length}건</span></div>
        <div>
          {bookings.map((b) => <BookingRow key={b.id} b={b} />)}
        </div>
        <div className="notice">
          <Icon name="info" size={16} />
          <span>예약 신청은 실제 업체로 전송되거나 확정되지 않는 모의 기능이에요. 일정 등록·알림은 4단계에서 연결됩니다.</span>
        </div>
      </div>
    </>
  );
}
