"use client";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { CONDITION_LABEL, SYMPTOM_OPTIONS, URGENT, type Condition, type HealthEntry } from "@/lib/health";

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** 건강 기록 입력 창(기획서: 건강 기록 입력 모달) — 폰에서는 아래에서 올라오는 시트 */
export default function HealthForm({ petId, petName, onClose, onSaved }: {
  petId: string; petName: string; onClose: () => void; onSaved: (e: HealthEntry) => void;
}) {
  const [date, setDate] = useState(localToday);
  const [weight, setWeight] = useState("");
  const [condition, setCondition] = useState<Condition | null>(null);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [other, setOther] = useState("");
  const [vaccine, setVaccine] = useState("");
  const [nextVaccine, setNextVaccine] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  const allSymptoms = [...symptoms, ...other.split(",").map((s) => s.trim()).filter(Boolean)];
  const urgentNow = Object.keys(URGENT).filter((k) => (allSymptoms.join(" ") + " " + note).includes(k));
  const toggle = (s: string) => setSymptoms((xs) => (xs.includes(s) ? xs.filter((x) => x !== s) : [...xs, s]));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true); setErrors({});
    try {
      const r = await fetch(`/api/pets/${petId}/health`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, weightKg: weight, condition, symptoms: allSymptoms, vaccine, nextVaccine, note }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setErrors(d.errors ?? { form: r.status === 401 ? "로그인이 끊겼어요. 다시 로그인해 주세요." : "저장하지 못했어요. 잠시 뒤 다시 눌러 주세요." }); return; }
      onSaved(d.entry);
    } catch {
      setErrors({ form: "인터넷 연결을 확인하고 다시 눌러 주세요." });
    } finally { setSaving(false); }
  }

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={`${petName} 건강 기록`} onClick={onClose}>
      <form className="sheet__panel" onClick={(e) => e.stopPropagation()} onSubmit={save} noValidate>
        <div className="sheet__head">
          <h3>{petName} 건강 기록</h3>
          <button type="button" className="icon-btn" aria-label="닫기" onClick={onClose}>닫기</button>
        </div>
        <div className="sheet__body">
          <div className="field-row field-row--2">
            <div className="field">
              <label className="field-label" htmlFor="h-date">날짜</label>
              <input id="h-date" className="input" type="date" value={date} max={localToday()} onChange={(e) => setDate(e.target.value)} />
              {errors.date && <p className="field-error">{errors.date}</p>}
            </div>
            <div className="field">
              <label className="field-label" htmlFor="h-weight">몸무게(kg)</label>
              <input id="h-weight" className="input" inputMode="decimal" placeholder="예: 28.3" value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^0-9.]/g, ""))} />
              {errors.weightKg && <p className="field-error">{errors.weightKg}</p>}
            </div>
          </div>

          <div className="field">
            <span className="field-label">오늘 컨디션</span>
            <div className="seg">
              {(Object.keys(CONDITION_LABEL) as Condition[]).map((c) => (
                <button key={c} type="button" className={`seg__item${condition === c ? " is-active" : ""}`} aria-pressed={condition === c} onClick={() => setCondition(condition === c ? null : c)}>
                  {CONDITION_LABEL[c]}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">보인 증상 <small className="muted">(여러 개 선택)</small></span>
            <div className="tag-pick">
              {SYMPTOM_OPTIONS.map((s) => (
                <button key={s} type="button" className={`chip${symptoms.includes(s) ? " is-active" : ""}`} aria-pressed={symptoms.includes(s)} onClick={() => toggle(s)}>{s}</button>
              ))}
            </div>
            <input className="input" style={{ marginTop: 8 }} placeholder="그 밖의 증상 (쉼표로 구분)" value={other} onChange={(e) => setOther(e.target.value)} />
          </div>

          {urgentNow.length > 0 && (
            <div className="notice notice--warn">
              <Icon name="alert" size={16} />
              <span><b>응급일 수 있는 신호예요.</b> 기록보다 먼저 동물병원(또는 24시 응급병원)에 연락하세요.</span>
            </div>
          )}

          <div className="field-row field-row--2">
            <div className="field">
              <label className="field-label" htmlFor="h-vac">예방접종</label>
              <input id="h-vac" className="input" placeholder="예: 종합백신, 광견병" value={vaccine} onChange={(e) => setVaccine(e.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="h-next">다음 접종 예정일</label>
              <input id="h-next" className="input" type="date" value={nextVaccine} min={date} onChange={(e) => setNextVaccine(e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="h-note">메모</label>
            <textarea id="h-note" className="input" rows={3} maxLength={500} placeholder="식사량, 배변, 산책 등 관찰한 것" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          {errors.form && <p className="field-error">{errors.form}</p>}
        </div>
        <div className="sheet__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? "저장 중…" : "저장"}</button>
        </div>
      </form>
    </div>
  );
}
