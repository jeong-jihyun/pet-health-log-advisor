"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import { send, uploadImage, usePhotos, useRoutines, useToday } from "@/lib/care-client";
import { REPEAT_LABEL, ROUTINE_KIND, timeLabel, type Photo, type Routine, type RoutineKind } from "@/lib/care";

/** 루틴 탭: 산책·식사 등 반복 돌봄과 '오늘 했음' 체크 */
export function RoutineTab({ petId }: { petId: string }) {
  const { items, setItems, isDemo } = useRoutines();
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ kind: "walk" as RoutineKind, title: "", repeat: "daily" as Routine["repeat"], time: "08:00" });
  const [err, setErr] = useState("");
  const today = useToday();
  const mine = (items ?? []).filter((r) => r.petId === petId);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try { const j = await send("/api/routines", "POST", { ...f, petId }); setItems((xs) => [...(xs ?? []), j.routine as Routine]); setAdding(false); setF({ ...f, title: "" }); }
    catch { setErr("저장하지 못했어요. 다시 눌러 주세요."); }
  }
  async function toggle(r: Routine) {
    const doneOn = r.doneOn === today ? null : today;
    setItems((xs) => (xs ?? []).map((x) => (x.id === r.id ? { ...x, doneOn } : x)));
    await send(`/api/routines/${r.id}`, "PATCH", { doneOn }).catch(() => setItems((xs) => (xs ?? []).map((x) => (x.id === r.id ? r : x))));
  }
  async function remove(r: Routine) {
    setItems((xs) => (xs ?? []).filter((x) => x.id !== r.id));
    await send(`/api/routines/${r.id}`, "DELETE").catch(() => setItems((xs) => [...(xs ?? []), r]));
  }

  return (
    <>
      <div className="section-head" style={{ marginTop: 18 }}>
        <h2>돌봄 루틴</h2>
        {isDemo ? <Link href="/login?next=/pets" className="btn btn--primary btn--sm"><Icon name="plus" size={16} /> 추가</Link>
          : <button type="button" className="btn btn--primary btn--sm" onClick={() => setAdding((v) => !v)}><Icon name="plus" size={16} /> 추가</button>}
      </div>
      {adding && (
        <form className="card routine-form" onSubmit={add}>
          <div className="seg">{(Object.keys(ROUTINE_KIND) as RoutineKind[]).map((k) => (
            <button key={k} type="button" className={`seg__item${f.kind === k ? " is-active" : ""}`} onClick={() => setF({ ...f, kind: k })}>{ROUTINE_KIND[k].label}</button>
          ))}</div>
          <input className="input" placeholder={`이름 (예: 아침 ${ROUTINE_KIND[f.kind].label})`} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <div className="field-row field-row--2">
            <div className="seg">{(Object.keys(REPEAT_LABEL) as Routine["repeat"][]).map((k) => (
              <button key={k} type="button" className={`seg__item${f.repeat === k ? " is-active" : ""}`} onClick={() => setF({ ...f, repeat: k })}>{REPEAT_LABEL[k]}</button>
            ))}</div>
            <input className="input" type="time" aria-label="시간" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />
          </div>
          {err && <p className="field-error">{err}</p>}
          <div className="pet-form__actions"><button type="button" className="btn btn--ghost" onClick={() => setAdding(false)}>취소</button><button type="submit" className="btn btn--primary">저장</button></div>
        </form>
      )}
      {items == null ? <div className="empty">불러오는 중…</div> : mine.length === 0 ? <div className="card empty">아직 루틴이 없어요. 산책·식사 같은 반복 돌봄을 추가해 보세요.</div> : (
        <div className="list">
          {mine.map((r) => {
            const k = ROUTINE_KIND[r.kind]; const done = r.doneOn === today;
            return (
              <div key={r.id} className={`list-item${done ? " is-done" : ""}`}>
                <span className={`ico ico--${k.tone}`}><Icon name={k.icon} size={18} /></span>
                <div className="grow"><b>{r.title}</b><div className="muted">{REPEAT_LABEL[r.repeat]}{r.time ? ` ${timeLabel(r.time)}` : ""}</div></div>
                <button type="button" className={`check${done ? " is-on" : ""}`} aria-pressed={done} disabled={isDemo} onClick={() => toggle(r)}>{done ? "오늘 완료" : "오늘 했어요"}</button>
                {!isDemo && <button type="button" className="icon-btn" aria-label={`${r.title} 삭제`} onClick={() => remove(r)}>삭제</button>}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

/** 앨범 탭: 사진 올리기·보기·삭제 */
export function GalleryTab({ petId, petName }: { petId: string; petName: string }) {
  const { items, setItems, isDemo } = usePhotos(petId);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [view, setView] = useState<Photo | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setMsg("");
    for (const file of [...files].slice(0, 10)) {
      try {
        const url = await uploadImage(file);
        const j = await send(`/api/pets/${petId}/photos`, "POST", { url });
        setItems((xs) => [j.photo as Photo, ...(xs ?? [])]);
      } catch { setMsg("일부 사진을 올리지 못했어요. 사진 파일(jpg·png·webp)인지 확인해 주세요."); }
    }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  }
  async function remove(p: Photo) {
    setView(null);
    setItems((xs) => (xs ?? []).filter((x) => x.id !== p.id));
    await send(`/api/pets/${petId}/photos/${p.id}`, "DELETE").catch(() => setItems((xs) => [p, ...(xs ?? [])]));
  }

  if (isDemo) return (
    <div className="card empty" style={{ marginTop: 18 }}>
      <span className="ico ico--blue" style={{ margin: "0 auto 10px" }}><Icon name="image" size={20} /></span>
      로그인하면 {petName}의 사진을 모아 둘 수 있어요.
      <div style={{ marginTop: 12 }}><Link href="/login?next=/pets" className="btn btn--primary btn--sm">로그인</Link></div>
    </div>
  );
  return (
    <>
      <div className="section-head" style={{ marginTop: 18 }}>
        <h2>앨범</h2>
        <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => fileRef.current?.click()}><Icon name="plus" size={16} /> {busy ? "올리는 중…" : "사진 올리기"}</button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      </div>
      {msg && <div className="notice notice--warn"><Icon name="alert" size={16} /><span>{msg}</span></div>}
      {items == null ? <div className="empty">불러오는 중…</div> : items.length === 0
        ? <div className="card empty">소중한 순간을 사진으로 남겨 보세요. 한 번에 10장까지 올릴 수 있어요.</div>
        : <div className="gallery">{items.map((p) => (
            <button key={p.id} type="button" className="gallery__item" onClick={() => setView(p)} aria-label={`${p.createdAt.slice(0, 10)} 사진 크게 보기`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" loading="lazy" />
            </button>
          ))}</div>}
      {view && (
        <div className="sheet sheet--photo" role="dialog" aria-modal="true" aria-label="사진 보기" onClick={() => setView(null)}>
          <div className="sheet__panel sheet__panel--small" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={view.url} alt={`${petName} 사진`} className="photo-view" />
            <p className="muted">{view.createdAt.slice(0, 10)}</p>
            <div className="sheet__actions"><button type="button" className="btn btn--danger" onClick={() => remove(view)}>사진 삭제</button><button type="button" className="btn btn--ghost" onClick={() => setView(null)}>닫기</button></div>
          </div>
        </div>
      )}
    </>
  );
}
