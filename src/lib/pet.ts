// 서버·화면 공용: 반려동물 입력값 구조와 검사
import type { Species } from "./demo";

export type PetRecord = {
  id: string;
  name: string;
  species: Species;
  breed: string;
  sex: "male" | "female" | "unknown";
  neutered: boolean;
  birth: string | null; // YYYY-MM
  weightKg: number | null;
  photoUrl: string | null;
  memo: string;
  tone: "sage" | "blue" | "lav" | "sand";
  /** 시험 데이터로 넣은 반려동물 */
  sample?: boolean;
};

export type PetInput = Omit<PetRecord, "id" | "sample">;

export const TONES = ["sage", "blue", "lav", "sand"] as const;
export const SEX_LABEL = { male: "남아", female: "여아", unknown: "모름" } as const;

export function validatePet(raw: Record<string, unknown>): { ok: true; value: PetInput } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const name = String(raw.name ?? "").trim();
  if (!name) errors.name = "이름을 적어 주세요.";
  else if (name.length > 20) errors.name = "이름은 20자까지 적을 수 있어요.";

  const species = String(raw.species ?? "");
  if (!["dog", "cat", "rabbit", "other"].includes(species)) errors.species = "종류를 골라 주세요.";

  const breed = String(raw.breed ?? "").trim().slice(0, 30);
  const sex = ["male", "female", "unknown"].includes(String(raw.sex)) ? (raw.sex as PetInput["sex"]) : "unknown";

  let birth: string | null = String(raw.birth ?? "").trim() || null;
  if (birth) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(birth)) errors.birth = "태어난 달을 골라 주세요.";
    else {
      const [y, m] = birth.split("-").map(Number);
      const now = new Date();
      if (y < 1990 || y * 12 + m > now.getFullYear() * 12 + now.getMonth() + 1) errors.birth = "앞으로의 날짜는 고를 수 없어요.";
    }
  }

  let weightKg: number | null = null;
  const w = String(raw.weightKg ?? "").trim();
  if (w) {
    const n = Number(w);
    if (!Number.isFinite(n) || n <= 0 || n > 120) errors.weightKg = "몸무게는 0보다 크고 120kg 이하로 적어 주세요.";
    else weightKg = Math.round(n * 1000) / 1000;
  }

  const photoUrl = raw.photoUrl ? String(raw.photoUrl) : null;
  if (photoUrl && !/^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(photoUrl) && !photoUrl.startsWith("/illust/")) {
    errors.photoUrl = "사진 주소가 올바르지 않아요.";
  }
  const memo = String(raw.memo ?? "").trim().slice(0, 300);
  const tone = (TONES as readonly string[]).includes(String(raw.tone)) ? (raw.tone as PetInput["tone"]) : "sage";
  birth = birth || null;

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, species: species as Species, breed, sex, neutered: Boolean(raw.neutered), birth, weightKg, photoUrl, memo, tone } };
}

// DB 행 → 화면용
export function rowToPet(r: Record<string, unknown>): PetRecord {
  return {
    id: String(r.id),
    name: String(r.name),
    species: r.species as Species,
    breed: String(r.breed ?? ""),
    sex: (r.sex as PetRecord["sex"]) ?? "unknown",
    neutered: Boolean(r.neutered),
    birth: (r.birth as string) ?? null,
    weightKg: r.weight_kg == null ? null : Number(r.weight_kg),
    photoUrl: (r.photo_url as string) ?? null,
    memo: String(r.memo ?? ""),
    tone: (r.tone as PetRecord["tone"]) ?? "sage",
    sample: Boolean(r.sample),
  };
}
