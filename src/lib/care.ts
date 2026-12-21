// 서버·화면 공용: 일정(모의 예약), 루틴, 앨범, 장바구니
import { products, type Booking } from "./demo";
import { buildSample } from "./sample";

export type ScheduleKind = Booking["kind"];
export type ScheduleStatus = "requested" | "planned" | "done" | "cancelled";
export type Schedule = { id: string; petId: string; kind: ScheduleKind; place: string; date: string; time: string; status: ScheduleStatus; note: string; businessId?: string | null; businessName?: string | null; reply?: string };

export type RoutineKind = "walk" | "meal" | "groom" | "play" | "other";
export type Routine = { id: string; petId: string; kind: RoutineKind; title: string; repeat: "daily" | "weekly" | "monthly"; time: string; doneOn: string | null };

export type Photo = { id: string; petId: string; url: string; caption: string; createdAt: string };
export type CartItem = { productId: string; qty: number };

export const KIND_LABEL: Record<ScheduleKind, string> = { vet: "동물병원 진료", vaccine: "예방접종", grooming: "그루밍", checkup: "정기 건강검진" };
export const SCHEDULE_STATUS: Record<ScheduleStatus, string> = { requested: "신청", planned: "예정", done: "완료", cancelled: "취소" };
export const ROUTINE_KIND: Record<RoutineKind, { label: string; icon: string; tone: string }> = {
  walk: { label: "산책", icon: "sun", tone: "sand" },
  meal: { label: "식사", icon: "bowl", tone: "sage" },
  groom: { label: "그루밍", icon: "scissors", tone: "lav" },
  play: { label: "놀이", icon: "activity", tone: "blue" },
  other: { label: "기타", icon: "note", tone: "sage" },
};
export const REPEAT_LABEL = { daily: "매일", weekly: "매주", monthly: "매달" } as const;

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
type Result<T> = { ok: true; value: T } | { ok: false; errors: Record<string, string> };
const str = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const toDate = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v ? String(v).slice(0, 10) : null);

export function validateSchedule(raw: Record<string, unknown>): Result<Omit<Schedule, "id">> {
  const errors: Record<string, string> = {};
  const petId = str(raw.petId, 40);
  if (!petId) errors.petId = "반려동물을 골라 주세요.";
  const kind = raw.kind as ScheduleKind;
  if (!(kind in KIND_LABEL)) errors.kind = "종류를 골라 주세요.";
  const date = str(raw.date, 10);
  if (!DATE.test(date)) errors.date = "날짜를 골라 주세요.";
  const time = str(raw.time, 5);
  if (time && !TIME.test(time)) errors.time = "시간을 확인해 주세요.";
  const status = (["requested", "planned", "done", "cancelled"].includes(String(raw.status)) ? raw.status : "requested") as ScheduleStatus;
  if (Object.keys(errors).length) return { ok: false, errors };
  const businessId = str(raw.businessId, 40) || null;
  return { ok: true, value: { petId, kind, place: str(raw.place, 40), date, time, status: businessId ? "requested" : status, note: str(raw.note, 300), businessId } };
}
export const rowToSchedule = (r: Record<string, unknown>): Schedule => ({
  id: String(r.id), petId: String(r.pet_id), kind: r.kind as ScheduleKind, place: String(r.place ?? ""),
  date: toDate(r.date) ?? "", time: String(r.time ?? ""), status: r.status as ScheduleStatus, note: String(r.note ?? ""),
  businessId: r.business_id ? String(r.business_id) : null, businessName: (r.business_name as string) ?? null, reply: String(r.reply ?? ""),
});

export function validateRoutine(raw: Record<string, unknown>): Result<Omit<Routine, "id" | "doneOn">> {
  const errors: Record<string, string> = {};
  const petId = str(raw.petId, 40);
  if (!petId) errors.petId = "반려동물을 골라 주세요.";
  const kind = (String(raw.kind) in ROUTINE_KIND ? raw.kind : "other") as RoutineKind;
  const title = str(raw.title, 30) || ROUTINE_KIND[kind].label;
  const repeat = (["daily", "weekly", "monthly"].includes(String(raw.repeat)) ? raw.repeat : "daily") as Routine["repeat"];
  const time = str(raw.time, 5);
  if (time && !TIME.test(time)) errors.time = "시간을 확인해 주세요.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { petId, kind, title, repeat, time } };
}
export const rowToRoutine = (r: Record<string, unknown>): Routine => ({
  id: String(r.id), petId: String(r.pet_id), kind: r.kind as RoutineKind, title: String(r.title),
  repeat: r.repeat as Routine["repeat"], time: String(r.time ?? ""), doneOn: toDate(r.done_on),
});
export const rowToPhoto = (r: Record<string, unknown>): Photo => ({
  id: String(r.id), petId: String(r.pet_id), url: String(r.url), caption: String(r.caption ?? ""),
  createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
});

export const productById = (id: string) => products.find((p) => p.id === id);

/** 로그인 전 예시: 시험 데이터와 같은 내용(오늘 기준으로 그때그때 만든다) */
export function demoSchedules(today: string): Schedule[] {
  return buildSample(today).flatMap((p) => p.schedules.map((x, i) => ({ ...x, id: `${p.demoId}-s${i}`, petId: p.demoId })));
}
export function demoRoutines(today: string): Routine[] {
  return buildSample(today).flatMap((p) => p.routines.map((x, i) => ({ ...x, id: `${p.demoId}-r${i}`, petId: p.demoId, doneOn: null })));
}

export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
export const timeLabel = (t: string) => {
  if (!TIME.test(t)) return t;
  const [h, m] = t.split(":").map(Number);
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(m).padStart(2, "0")}`;
};
