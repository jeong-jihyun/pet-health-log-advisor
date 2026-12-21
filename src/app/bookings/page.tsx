import BookingsView from "@/components/Schedules";

export const metadata = { title: "예약·일정 — PAWNOTE Care" };

export default function BookingsPage() {
  return (
    <>
      <div className="eyebrow">YOUR PET&apos;S SCHEDULE</div>
      <h1 className="headline">예약과<br /><span>케어 일정</span></h1>
      <BookingsView />
    </>
  );
}
