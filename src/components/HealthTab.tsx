"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import { weightText } from "@/lib/format";
import HealthForm from "./HealthForm";
import { useSession } from "@/lib/session";
import { advise, CONDITION_LABEL, demoEntries, DISCLAIMER, type HealthEntry } from "@/lib/health";
import { useToday } from "@/lib/care-client";

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** 반려동물 한 마리의 건강 기록을 불러오고 추가·삭제한다 */
export function useHealth(petId: string) {
  const { isDemo, reload } = useSession();
  const [entries, setEntries] = useState<HealthEntry[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (isDemo) return;
    let alive = true;
    fetch(`/api/pets/${petId}/health`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (alive) setEntries(d.entries ?? []); })
      .catch(() => { if (alive) setError("기록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요."); });
    return () => { alive = false; };
  }, [petId, isDemo]);
  const list = isDemo ? demoEntries(petId) : entries;
  const sorted = (xs: HealthEntry[]) => [...xs].sort((a, b) => a.date.localeCompare(b.date));
  return {
    isDemo,
    entries: list ? sorted(list) : null,
    error,
    added(e: HealthEntry) { setEntries((xs) => sorted([...(xs ?? []), e])); if (e.weightKg != null) void reload(); },
    async remove(id: string) {
      const r = await fetch(`/api/pets/${petId}/health/${id}`, { method: "DELETE" });
      if (r.ok) { setEntries((xs) => (xs ?? []).filter((x) => x.id !== id)); void reload(); }
      return r.ok;
    },
  };
}

function AdviceCard({ entries }: { entries: HealthEntry[] }) {
  const t = useToday();
  const a = useMemo(() => advise(entries, t || "1970-01-01"), [entries, t]);
  const calm = !a.urgent.length && !a.watch.length && !a.weight?.flag;
  return (
    <div className={`advice${a.urgent.length ? " advice--urgent" : calm ? "" : " advice--watch"}`}>
      {a.urgent.length > 0 && (
        <div className="advice__row">
          <Icon name="alert" size={18} />
          <div><b>지금 동물병원(또는 24시 응급병원)에 연락하세요.</b><div>{a.urgent.join(" ")}</div></div>
        </div>
      )}
      {a.watch.map((w) => (
        <div key={w} className="advice__row"><Icon name="info" size={18} /><div><b>{w}</b> — 진료 상담을 권해요.</div></div>
      ))}
      {a.weight?.flag && (
        <div className="advice__row"><Icon name="scale" size={18} />
          <div><b>몸무게가 {weightText(a.weight.from)} → {weightText(a.weight.to)} ({a.weight.changePct > 0 ? "+" : ""}{a.weight.changePct}%)로 변했어요.</b> 수의사와 상담해 보세요.</div>
        </div>
      )}
      {calm && <div className="advice__row"><Icon name="shield" size={18} /><div><b>기록상 눈에 띄는 위험 신호는 없어요.</b> 계속 기록해 주세요.</div></div>}
      {a.nextVaccine && <div className="advice__row"><Icon name="syringe" size={18} /><div>다음 예방접종 예정일 <b>{a.nextVaccine}</b></div></div>}
      <p className="advice__note">{DISCLAIMER}</p>
    </div>
  );
}

function WeightChart({ entries }: { entries: HealthEntry[] }) {
  const pts = entries.filter((e) => e.weightKg != null).slice(-12);
  if (pts.length < 2) return <div className="card empty">몸무게를 두 번 이상 기록하면 변화 그래프가 보여요.</div>;
  const ws = pts.map((p) => p.weightKg!);
  const min = Math.min(...ws), max = Math.max(...ws);
  // 작은 차이가 크게 보이지 않도록 세로 폭을 최소 '몸무게의 10%'로 잡는다
  const span = Math.max(max - min, max * 0.1);
  const lo = (min + max) / 2 - span / 2;
  const W = 320, H = 120, pad = 18;
  const xy = pts.map((p, i) => [pad + (i * (W - pad * 2)) / (pts.length - 1), H - pad - ((p.weightKg! - lo) / span) * (H - pad * 2)]);
  return (
    <div className="card chart">
      <div className="chart__head"><b>체중 변화</b><span className="muted">최근 {pts.length}회 · {weightText(min)}~{weightText(max)}</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`몸무게 ${ws.map(weightText).join(", ")}`}>
        <polyline points={xy.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--caramel)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill="var(--paper)" stroke="var(--caramel)" strokeWidth="2" />)}
      </svg>
      <div className="chart__axis"><span>{pts[0].date.slice(5)}</span><span>{pts[pts.length - 1].date.slice(5)}</span></div>
    </div>
  );
}

function EntryRow({ e, onDelete }: { e: HealthEntry; onDelete?: () => void }) {
  const bits = [
    e.weightKg != null ? weightText(e.weightKg) : "",
    e.condition ? `컨디션 ${CONDITION_LABEL[e.condition]}` : "",
    e.vaccine ? `예방접종 ${e.vaccine}` : "",
  ].filter(Boolean);
  return (
    <div className="list-item entry">
      <div className="date-pill"><span>{Number(e.date.slice(5, 7))}월</span><b>{Number(e.date.slice(8))}</b></div>
      <div className="grow">
        <b>{bits.join(" · ") || "관찰 기록"}</b>
        {e.symptoms.length > 0 && <div className="entry__tags">{e.symptoms.map((s) => <span key={s} className="tag">{s}</span>)}</div>}
        {e.note && <div className="muted entry__note">{e.note}</div>}
      </div>
      {onDelete && <button type="button" className="icon-btn" aria-label={`${e.date} 기록 삭제`} onClick={onDelete}>삭제</button>}
    </div>
  );
}

export default function HealthTab({ petId, petName, h }: { petId: string; petName: string; h: ReturnType<typeof useHealth> }) {
  const [open, setOpen] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  return (
    <>
      <div className="section-head" style={{ marginTop: 18 }}>
        <h2>건강 기록</h2>
        {h.isDemo
          ? <Link href={`/login?next=/pets`} className="btn btn--primary btn--sm"><Icon name="plus" size={16} /> 기록하기</Link>
          : <button type="button" className="btn btn--primary btn--sm" onClick={() => setOpen(true)}><Icon name="plus" size={16} /> 기록하기</button>}
      </div>
      {h.error && <div className="notice notice--warn"><Icon name="alert" size={16} /><span>{h.error}</span></div>}
      {h.entries == null ? <div className="empty">불러오는 중…</div> : (
        <>
          <AdviceCard entries={h.entries} />
          <WeightChart entries={h.entries} />
          <div className="section-head"><h2>기록 목록</h2><span className="muted">{h.entries.length}건</span></div>
          {h.entries.length === 0
            ? <div className="card empty">아직 기록이 없어요. 몸무게나 오늘 컨디션부터 적어 보세요.</div>
            : <div className="list">{[...h.entries].reverse().map((e) => (
                <EntryRow key={e.id} e={e} onDelete={h.isDemo ? undefined : () => setConfirmId(e.id)} />
              ))}</div>}
        </>
      )}
      <div className="notice notice--warn">
        <Icon name="alert" size={16} />
        <span>숨쉬기 힘들어하거나 경련·쓰러짐이 보이면 기록보다 먼저 동물병원에 연락하세요. 이 서비스는 진단·처방을 하지 않습니다.</span>
      </div>

      {open && <HealthForm petId={petId} petName={petName} onClose={() => setOpen(false)} onSaved={(e) => { h.added(e); setOpen(false); }} />}
      {confirmId && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="기록 삭제 확인" onClick={() => setConfirmId(null)}>
          <div className="sheet__panel sheet__panel--small" onClick={(ev) => ev.stopPropagation()}>
            <h3>이 기록을 지울까요?</h3>
            <p className="muted">지운 기록은 되돌릴 수 없어요.</p>
            <div className="sheet__actions">
              <button type="button" className="btn btn--ghost" onClick={() => setConfirmId(null)}>취소</button>
              <button type="button" className="btn btn--danger" onClick={async () => { const id = confirmId; setConfirmId(null); await h.remove(id); }}>삭제</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
