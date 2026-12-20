import { BOOKING_LABEL, STATUS_LABEL, pets, type Booking } from "@/lib/demo";
import { DDay } from "./Relative";

export default function BookingRow({ b }: { b: Booking }) {
  const pet = pets.find((p) => p.id === b.petId);
  const [, m, d] = b.date.split("-");
  return (
    <div className="card row">
      <div className="date-box">{Number(m)}월<b>{Number(d)}</b></div>
      <div className="grow">
        <div className="bold ellipsis">{BOOKING_LABEL[b.kind]}{pet ? ` · ${pet.name}` : ""}</div>
        <div className="muted ellipsis">{b.place} · {b.time} · <DDay date={b.date} /></div>
      </div>
      <span className={`badge badge--${b.status}`}>{STATUS_LABEL[b.status]}</span>
    </div>
  );
}
