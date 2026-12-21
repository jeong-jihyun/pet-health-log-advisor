// 서버·화면 공용: 건강 기록 구조, 입력 검사, 안내 규칙(petlog/advice.py를 옮김)
// 진단·약 이름·용량 안내는 하지 않는다. 기준 수치는 수의사 검수 전 예시다.

export type Condition = "good" | "ok" | "bad";

export type HealthEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number | null;
  condition: Condition | null;
  symptoms: string[];
  vaccine: string;
  nextVaccine: string | null; // YYYY-MM-DD
  note: string;
};

export type HealthInput = Omit<HealthEntry, "id">;

export const CONDITION_LABEL: Record<Condition, string> = { good: "좋음", ok: "보통", bad: "나쁨" };
export const SYMPTOM_OPTIONS = ["구토", "설사", "기침", "식욕부진", "절뚝거림", "무기력", "혈변", "호흡곤란", "경련"];

// 흔히 알려진 응급 신호만 담은 보수적 목록 (수의사 검수 전 예시)
export const URGENT: Record<string, string> = {
  호흡곤란: "숨쉬기 힘든 모습은 응급일 수 있습니다.",
  경련: "경련은 응급일 수 있습니다.",
  발작: "발작은 응급일 수 있습니다.",
  초콜릿: "초콜릿 섭취는 위험할 수 있습니다.",
  자일리톨: "자일리톨 섭취는 위험할 수 있습니다.",
  포도: "포도·건포도 섭취는 위험할 수 있습니다.",
  "피 섞인 구토": "피가 섞인 구토는 응급일 수 있습니다.",
  혈변: "혈변은 빨리 진료가 필요할 수 있습니다.",
  "소변 못": "소변을 못 보는 것은 특히 고양이에서 응급일 수 있습니다.",
  "배가 부풀": "갑자기 배가 부푸는 것은 응급일 수 있습니다.",
  의식: "의식이 흐린 것은 응급일 수 있습니다.",
  쓰러: "쓰러짐은 응급일 수 있습니다.",
  독: "독성 물질 섭취가 의심되면 응급입니다.",
};
// 최근 7일 안에 이 횟수 이상이면 진료 상담 권장 (예시 기준)
export const WATCH: Record<string, number> = { 구토: 3, 설사: 3, 기침: 5, 식욕부진: 3, 절뚝: 3 };
export const WEIGHT_LIMIT = 0.1; // 30일 안 10% 이상 변화
export const DISCLAIMER = "일반 정보이며 진단이 아니에요. 약 이름·용량은 안내하지 않아요. 기준은 수의사 검수 전 예시예요. 걱정되면 수의사와 상담하세요.";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const dayDiff = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);

export function validateHealth(raw: Record<string, unknown>): { ok: true; value: HealthInput } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const date = String(raw.date ?? "");
  if (!DATE.test(date) || Number.isNaN(Date.parse(date))) errors.date = "날짜를 골라 주세요.";

  let weightKg: number | null = null;
  if (raw.weightKg !== null && raw.weightKg !== undefined && raw.weightKg !== "") {
    const w = Number(raw.weightKg);
    if (!Number.isFinite(w) || w <= 0 || w > 200) errors.weightKg = "몸무게는 0보다 크고 200kg 이하로 적어 주세요.";
    else weightKg = Math.round(w * 100) / 100;
  }
  const c = raw.condition;
  const condition = c === "good" || c === "ok" || c === "bad" ? c : null;
  const symptoms = Array.isArray(raw.symptoms)
    ? [...new Set(raw.symptoms.map((s) => String(s).trim()).filter(Boolean).map((s) => s.slice(0, 30)))].slice(0, 12)
    : [];
  const vaccine = String(raw.vaccine ?? "").trim().slice(0, 40);
  const nv = String(raw.nextVaccine ?? "");
  const nextVaccine = DATE.test(nv) ? nv : null;
  const note = String(raw.note ?? "").trim().slice(0, 500);

  if (!errors.date && weightKg == null && !condition && !symptoms.length && !vaccine && !note)
    errors.form = "몸무게·컨디션·증상·예방접종·메모 중 하나는 적어 주세요.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { date, weightKg, condition, symptoms, vaccine, nextVaccine, note } };
}

export function rowToEntry(r: Record<string, unknown>): HealthEntry {
  const d = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v ? String(v).slice(0, 10) : null);
  return {
    id: String(r.id),
    date: d(r.date) ?? "",
    weightKg: r.weight_kg == null ? null : Number(r.weight_kg),
    condition: (r.condition as Condition) ?? null,
    symptoms: (r.symptoms as string[]) ?? [],
    vaccine: String(r.vaccine ?? ""),
    nextVaccine: d(r.next_vaccine),
    note: String(r.note ?? ""),
  };
}

export type Advice = {
  urgent: string[];
  watch: string[];
  weight: { from: number; to: number; changePct: number; flag: boolean } | null;
  nextVaccine: string | null;
};

/** entries: 날짜 오름차순. today: YYYY-MM-DD(보호자 기기 날짜) */
export function advise(entries: HealthEntry[], today: string): Advice {
  const recent = entries.filter((e) => { const d = dayDiff(today, e.date); return d >= 0 && d <= 1; });
  const urgent = new Set<string>();
  for (const e of recent) {
    const text = e.symptoms.join(" ") + " " + e.note;
    for (const [k, msg] of Object.entries(URGENT)) if (text.includes(k)) urgent.add(msg);
  }
  const cnt: Record<string, number> = {};
  for (const e of entries) {
    const d = dayDiff(today, e.date);
    if (d < 0 || d >= 7) continue;
    for (const s of e.symptoms) for (const k of Object.keys(WATCH)) if (s.includes(k)) cnt[k] = (cnt[k] ?? 0) + 1;
  }
  const watch = Object.entries(cnt).filter(([k, n]) => n >= WATCH[k]).map(([k, n]) => `최근 7일 '${k}' 기록 ${n}회`);

  let weight: Advice["weight"] = null;
  const pts = entries.filter((e) => e.weightKg != null);
  if (pts.length >= 2) {
    const last = pts[pts.length - 1];
    const base = pts.filter((p) => p.date !== last.date && dayDiff(last.date, p.date) <= 30);
    if (base.length) {
      const first = base[0];
      const ch = (last.weightKg! - first.weightKg!) / first.weightKg!;
      weight = { from: first.weightKg!, to: last.weightKg!, changePct: Math.round(ch * 1000) / 10, flag: Math.abs(ch) >= WEIGHT_LIMIT };
    }
  }
  const upcoming = entries.map((e) => e.nextVaccine).filter((d): d is string => !!d && dayDiff(d, today) >= 0).sort();
  return { urgent: [...urgent].sort(), watch, weight, nextVaccine: upcoming[0] ?? null };
}

/** 로그인 전 예시 기록 */
export function demoEntries(petId: string): HealthEntry[] {
  const day = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  const e = (n: number, p: Partial<HealthEntry>): HealthEntry => ({ id: `demo-${n}`, date: day(n), weightKg: null, condition: null, symptoms: [], vaccine: "", nextVaccine: null, note: "", ...p });
  const all: Record<string, HealthEntry[]> = {
    buddy: [
      e(28, { weightKg: 28.4, condition: "good" }),
      e(21, { weightKg: 28.2, condition: "good", vaccine: "종합백신", nextVaccine: day(-337) }),
      e(14, { weightKg: 28.0, condition: "ok", symptoms: ["식욕부진"], note: "사료를 반쯤 남김" }),
      e(7, { weightKg: 28.1, condition: "good" }),
      e(1, { weightKg: 28.3, condition: "good", note: "산책 40분" }),
    ],
    lily: [e(10, { weightKg: 4.3, condition: "good" }), e(2, { weightKg: 4.2, condition: "ok" })],
    coco: [e(5, { weightKg: 1.8, condition: "good" })],
  };
  return all[petId] ?? [];
}
