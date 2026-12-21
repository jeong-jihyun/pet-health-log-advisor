"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import { DDay } from "./Relative";
import { useSession } from "@/lib/session";
import { send, useSchedules, useToday, useQueryParam } from "@/lib/care-client";
import { KIND_LABEL, SCHEDULE_STATUS, localToday, timeLabel, type Schedule, type ScheduleKind } from "@/lib/care";
import { BUSINESS_KIND, type Business } from "@/lib/business";

export function ScheduleRow({ s, petName, onAction }: { s: Schedule; petName?: string; onAction?: (s: Schedule) => void }) {
  const [, m, d] = s.date.split("-");
  return (
    <div className={`card row${s.status === "cancelled" ? " is-faded" : ""}`}>
      <div className="date-box">{Number(m)}월<b>{Number(d)}</b></div>
      <div className="grow">
        <div className="bold ellipsis">{KIND_LABEL[s.kind]}{petName ? ` · ${petName}` : ""}</div>
        <div className="muted ellipsis">{[s.businessName ?? s.place, timeLabel(s.time)].filter(Boolean).join(" · ")}{s.status !== "done" && s.status !== "cancelled" && <> · <DDay date={s.date} /></>}</div>
        {s.reply && <div className="reply">💬 {s.reply}</div>}
      </div>
      {onAction
        ? <button type="button" className={`badge badge--${s.status} badge--btn`} onClick={() => onAction(s)} aria-label={`${KIND_LABEL[s.kind]} 일정 관리`}>{SCHEDULE_STATUS[s.status]} ▾</button>
        : <span className={`badge badge--${s.status}`}>{SCHEDULE_STATUS[s.status]}</span>}
    </div>
  );
}

/** 다가오는 일정(홈·반려동물 상세에서 사용) */
export function UpcomingSchedules({ petId, limit = 3 }: { petId?: string; limit?: number }) {
  const { pets } = useSession();
  const { items } = useSchedules();
  const today = useToday();
  if (!items || !today) return <div className="empty">불러오는 중…</div>;
  const list = items.filter((s) => (!petId || s.petId === petId) && s.date >= today && (s.status === "planned" || s.status === "requested")).slice(0, limit);
  if (!list.length) return <div className="card empty">예정된 일정이 없어요. <Link href="/bookings" className="link">일정 추가</Link></div>;
  return <>{list.map((s) => <ScheduleRow key={s.id} s={s} petName={pets.find((p) => p.id === s.petId)?.name} />)}</>;
}

function ScheduleForm({ onClose, onSaved, initialKind }: { onClose: () => void; onSaved: (s: Schedule) => void; initialKind?: ScheduleKind }) {
  const { pets } = useSession();
  const [f, setF] = useState({ petId: pets[0]?.id ?? "", kind: initialKind ?? ("vet" as ScheduleKind), place: "", date: localToday(), time: "10:00", note: "", status: "requested", businessId: "" });
  const [biz, setBiz] = useState<Business[]>([]);
  useEffect(() => { fetch("/api/businesses").then((r) => r.json()).then((d) => setBiz(d.businesses ?? [])).catch(() => {}); }, []);
  const fit = biz.filter((b) => (f.kind === "grooming" ? b.kind === "grooming" : b.kind === "vet" || b.kind === "hotel"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErrors({});
    try { const j = await send("/api/schedules", "POST", f); onSaved(j.schedule as Schedule); }
    catch (err) { setErrors((err as { errors?: Record<string, string> }).errors ?? { form: "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요." }); }
    finally { setBusy(false); }
  }
  if (!pets.length) return (
    <div className="sheet" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="sheet__panel sheet__panel--small" onClick={(e) => e.stopPropagation()}>
        <h3>먼저 반려동물을 등록해 주세요</h3>
        <div className="sheet__actions"><button type="button" className="btn btn--ghost" onClick={onClose}>닫기</button><Link href="/pets/new" className="btn btn--primary">등록하기</Link></div>
      </div>
    </div>
  );
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="일정 추가" onClick={onClose}>
      <form className="sheet__panel" onClick={(e) => e.stopPropagation()} onSubmit={save} noValidate>
        <div className="sheet__head"><h3>예약·일정 추가</h3><button type="button" className="icon-btn" onClick={onClose}>닫기</button></div>
        <div className="sheet__body">
          <div className="field">
            <span className="field-label">반려동물</span>
            <div className="seg">{pets.map((p) => <button key={p.id} type="button" className={`seg__item${f.petId === p.id ? " is-active" : ""}`} onClick={() => set("petId", p.id)}>{p.name}</button>)}</div>
            {errors.petId && <p className="field-error">{errors.petId}</p>}
          </div>
          <div className="field">
            <span className="field-label">종류</span>
            <div className="seg">{(Object.keys(KIND_LABEL) as ScheduleKind[]).map((k) => <button key={k} type="button" className={`seg__item${f.kind === k ? " is-active" : ""}`} onClick={() => set("kind", k)}>{KIND_LABEL[k]}</button>)}</div>
          </div>
          <div className="field">
            <span className="field-label">어디로 예약할까요?</span>
            <div className="biz-pick">
              {fit.map((b) => (
                <button key={b.id} type="button" className={`biz-opt${f.businessId === b.id ? " is-active" : ""}`} onClick={() => set("businessId", b.id)}>
                  <b>{b.name}</b><small>{BUSINESS_KIND[b.kind]}{b.hours ? ` · ${b.hours}` : ""}{b.phone ? ` · ${b.phone}` : ""}</small>{b.address && <small>{b.address} {b.addressDetail}</small>}
                </button>
              ))}
              <button type="button" className={`biz-opt${!f.businessId ? " is-active" : ""}`} onClick={() => set("businessId", "")}><b>직접 적기</b><small>등록되지 않은 곳(내 일정으로만 저장)</small></button>
            </div>
            {errors.businessId && <p className="field-error">{errors.businessId}</p>}
          </div>
          {!f.businessId && (
            <div className="field">
              <label className="field-label" htmlFor="s-place">장소</label>
              <input id="s-place" className="input" placeholder="예: 우리동네 동물병원" value={f.place} onChange={(e) => set("place", e.target.value)} />
            </div>
          )}
          <div className="field-row field-row--2">
            <div className="field"><label className="field-label" htmlFor="s-date">날짜</label><input id="s-date" className="input" type="date" value={f.date} onChange={(e) => set("date", e.target.value)} />{errors.date && <p className="field-error">{errors.date}</p>}</div>
            <div className="field"><label className="field-label" htmlFor="s-time">시간</label><input id="s-time" className="input" type="time" value={f.time} onChange={(e) => set("time", e.target.value)} /></div>
          </div>
          {!f.businessId && <div className="field">
            <span className="field-label">상태</span>
            <div className="seg">
              <button type="button" className={`seg__item${f.status === "requested" ? " is-active" : ""}`} onClick={() => set("status", "requested")}>예약 신청</button>
              <button type="button" className={`seg__item${f.status === "planned" ? " is-active" : ""}`} onClick={() => set("status", "planned")}>확정된 일정</button>
            </div>
          </div>}
          <div className="field"><label className="field-label" htmlFor="s-note">메모</label><textarea id="s-note" className="input" rows={2} value={f.note} onChange={(e) => set("note", e.target.value)} /></div>
          <div className="notice"><Icon name="info" size={16} /><span>{f.businessId ? "업체로 예약 신청이 전달돼요. 업체가 확정·거절하거나 다른 시간을 제안하면 알림으로 알려 드려요." : "직접 적은 곳은 업체로 전달되지 않고 내 일정에만 저장돼요."}</span></div>
          {errors.form && <p className="field-error">{errors.form}</p>}
        </div>
        <div className="sheet__actions"><button type="button" className="btn btn--ghost" onClick={onClose}>취소</button><button type="submit" className="btn btn--primary" disabled={busy}>{busy ? "저장 중…" : "저장"}</button></div>
      </form>
    </div>
  );
}

/** 예약 화면 전체 */
export default function BookingsView() {
  const { pets } = useSession();
  const { items, setItems, isDemo, error } = useSchedules();
  const [open, setOpen] = useState(false);
  // 서비스 화면 카드(?new=vet|grooming)로 들어오면 신청 창을 바로 연다
  const qNew = useQueryParam("new");
  const kind0: ScheduleKind | undefined = qNew === "vet" || qNew === "grooming" ? qNew : undefined;
  const [autoClosed, setAutoClosed] = useState(false);
  const showForm = open || (!!kind0 && !autoClosed);
  const [act, setAct] = useState<Schedule | null>(null);
  const today = useToday();
  const upcoming = (items ?? []).filter((s) => s.date >= today && s.status !== "done" && s.status !== "cancelled");
  const past = (items ?? []).filter((s) => !upcoming.includes(s)).reverse();
  const nameOf = (id: string) => pets.find((p) => p.id === id)?.name;

  async function change(s: Schedule, status: Schedule["status"] | "delete") {
    setAct(null);
    if (status === "delete") { await send(`/api/schedules/${s.id}`, "DELETE"); setItems((xs) => (xs ?? []).filter((x) => x.id !== s.id)); return; }
    const j = await send(`/api/schedules/${s.id}`, "PATCH", { status });
    setItems((xs) => (xs ?? []).map((x) => (x.id === s.id ? (j.schedule as Schedule) : x)));
  }

  return (
    <div className="narrow">
      {isDemo
        ? <Link href="/login?next=/bookings" className="btn btn--primary btn--block"><Icon name="plus" size={18} /> 예약 신청하기</Link>
        : <button type="button" className="btn btn--primary btn--block" onClick={() => setOpen(true)}><Icon name="plus" size={18} /> 예약 신청하기</button>}
      {error && <div className="notice notice--warn"><Icon name="alert" size={16} /><span>{error}</span></div>}
      <div className="section-head"><h2>다가오는 일정</h2><span className="muted">{upcoming.length}건</span></div>
      {items == null || !today ? <div className="empty">불러오는 중…</div>
        : upcoming.length ? upcoming.map((s) => <ScheduleRow key={s.id} s={s} petName={nameOf(s.petId)} onAction={isDemo ? undefined : setAct} />)
        : <div className="card empty">다가오는 일정이 없어요.</div>}
      {past.length > 0 && (
        <>
          <div className="section-head"><h2>지난·완료 일정</h2><span className="muted">{past.length}건</span></div>
          {past.map((s) => <ScheduleRow key={s.id} s={s} petName={nameOf(s.petId)} onAction={isDemo ? undefined : setAct} />)}
        </>
      )}
      <div className="notice">
        <Icon name="info" size={16} />
        <span>등록된 업체를 고르면 예약 신청이 업체로 전달되고, 결과는 알림으로 와요. 직접 적은 곳은 내 일정에만 저장돼요.</span>
      </div>
      {showForm && <ScheduleForm initialKind={open ? undefined : kind0} onClose={() => { setOpen(false); setAutoClosed(true); }} onSaved={(s) => { setItems((xs) => [...(xs ?? []), s].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))); setOpen(false); setAutoClosed(true); }} />}
      {act && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="일정 관리" onClick={() => setAct(null)}>
          <div className="sheet__panel sheet__panel--small" onClick={(e) => e.stopPropagation()}>
            <h3>{KIND_LABEL[act.kind]} · {act.date}</h3>
            <div className="sheet__list">
              {act.status !== "planned" && <button type="button" className="btn btn--ghost" onClick={() => change(act, "planned")}>예정으로 바꾸기</button>}
              {act.status !== "done" && <button type="button" className="btn btn--ghost" onClick={() => change(act, "done")}>완료로 표시</button>}
              {act.status !== "cancelled" && <button type="button" className="btn btn--ghost" onClick={() => change(act, "cancelled")}>취소로 표시</button>}
              <button type="button" className="btn btn--danger" onClick={() => change(act, "delete")}>일정 삭제</button>
              <button type="button" className="btn btn--ghost" onClick={() => setAct(null)}>닫기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
