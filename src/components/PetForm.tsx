"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "./Icon";
import PetPhoto from "./PetPhoto";
import { useSession } from "@/lib/session";
import { TONES, type PetRecord } from "@/lib/pet";
import { SPECIES_LABEL } from "@/lib/demo";

type Form = { name: string; species: string; breed: string; sex: string; neutered: boolean; birth: string; weightKg: string; photoUrl: string | null; memo: string; tone: PetRecord["tone"] };

const EMPTY: Form = { name: "", species: "dog", breed: "", sex: "unknown", neutered: false, birth: "", weightKg: "", photoUrl: null, memo: "", tone: "sage" };

// 사진을 긴 변 1280px로 줄여 올립니다(용량·속도 절약)
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/webp", 0.85));
}

export default function PetForm({ pet }: { pet?: PetRecord }) {
  const router = useRouter();
  const { reload } = useSession();
  const [f, setF] = useState<Form>(pet ? {
    name: pet.name, species: pet.species, breed: pet.breed, sex: pet.sex, neutered: pet.neutered, birth: pet.birth ?? "",
    weightKg: pet.weightKg == null ? "" : String(pet.weightKg), photoUrl: pet.photoUrl, memo: pet.memo, tone: pet.tone,
  } : EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const thisMonth = new Date().toISOString().slice(0, 7);

  async function onFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setMsg("사진 파일만 올릴 수 있어요."); return; }
    setUploading(true); setMsg(null);
    try {
      const blob = await shrink(file);
      const fd = new FormData();
      fd.append("file", new File([blob], "pet.webp", { type: "image/webp" }));
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      set("photoUrl", j.url);
    } catch (e) {
      setMsg((e as Error).message === "not_ready" ? "사진 저장소를 연결하는 중이에요. 사진 없이 먼저 저장할 수 있어요." : "사진을 올리지 못했어요. 다른 사진으로 시도해 주세요.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function save() {
    setBusy(true); setMsg(null); setErrors({});
    const r = await fetch(pet ? `/api/pets/${pet.id}` : "/api/pets", {
      method: pet ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { await reload(); router.push(`/pets/${j.pet.id}`); return; }
    if (j.errors) setErrors(j.errors);
    else if (j.error === "login") router.push("/login?next=/pets/new");
    else if (j.error === "limit") setMsg("반려동물은 20마리까지 등록할 수 있어요.");
    else setMsg("저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  }

  async function remove() {
    if (!pet || !confirm(`${pet.name}의 프로필을 지울까요? 지우면 되돌릴 수 없어요.`)) return;
    setBusy(true);
    const r = await fetch(`/api/pets/${pet.id}`, { method: "DELETE" });
    setBusy(false);
    if (r.ok) { await reload(); router.push("/pets"); } else setMsg("지우지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  }

  const err = (k: string) => errors[k] && <p className="field-error" role="alert">{errors[k]}</p>;

  return (
    <form className="pet-form" onSubmit={(e) => { e.preventDefault(); void save(); }} noValidate>
      <div className="pet-form__photo">
        <div className="pet-form__preview"><PetPhoto pet={{ name: f.name || "반려동물", tone: f.tone, photoUrl: f.photoUrl }} /></div>
        <div className="grow">
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
              <Icon name="image" size={16} /> {uploading ? "올리는 중…" : f.photoUrl ? "사진 바꾸기" : "사진 올리기"}
            </button>
            {f.photoUrl && <button type="button" className="btn btn--ghost btn--sm" onClick={() => set("photoUrl", null)}>사진 빼기</button>}
          </div>
          <p className="muted" style={{ margin: "6px 0 0" }}>사진이 없으면 아래 색으로 보여요.</p>
          <div className="tone-pick" role="radiogroup" aria-label="바탕색">
            {TONES.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={f.tone === t} aria-label={t} className={`tone-dot tone-${t}${f.tone === t ? " is-active" : ""}`} onClick={() => set("tone", t)} />
            ))}
          </div>
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="pf-name">이름 <em>필수</em></label>
        <input id="pf-name" className="input" value={f.name} maxLength={20} onChange={(e) => set("name", e.target.value)} placeholder="예: 보리" />
        {err("name")}
      </div>

      <div className="field">
        <span className="field-label">종류 <em>필수</em></span>
        <div className="seg">
          {(Object.keys(SPECIES_LABEL) as (keyof typeof SPECIES_LABEL)[]).map((s) => (
            <button key={s} type="button" className={`seg__item${f.species === s ? " is-active" : ""}`} onClick={() => set("species", s)} aria-pressed={f.species === s}>{SPECIES_LABEL[s]}</button>
          ))}
        </div>
        {err("species")}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="pf-breed">품종</label>
        <input id="pf-breed" className="input" value={f.breed} maxLength={30} onChange={(e) => set("breed", e.target.value)} placeholder="예: 골든 리트리버 (몰라도 괜찮아요)" />
      </div>

      <div className="field-row">
        <div className="field">
          <span className="field-label">성별</span>
          <div className="seg">
            {([["male", "남아"], ["female", "여아"], ["unknown", "모름"]] as const).map(([v, l]) => (
              <button key={v} type="button" className={`seg__item${f.sex === v ? " is-active" : ""}`} onClick={() => set("sex", v)} aria-pressed={f.sex === v}>{l}</button>
            ))}
          </div>
        </div>
        <label className="check">
          <input type="checkbox" checked={f.neutered} onChange={(e) => set("neutered", e.target.checked)} /> 중성화 했어요
        </label>
      </div>

      <div className="field-row">
        <div className="field">
          <label className="field-label" htmlFor="pf-birth">태어난 달</label>
          <input id="pf-birth" className="input" type="month" max={thisMonth} value={f.birth} onChange={(e) => set("birth", e.target.value)} />
          {err("birth")}
        </div>
        <div className="field">
          <label className="field-label" htmlFor="pf-weight">지금 몸무게 (kg)</label>
          <input id="pf-weight" className="input" inputMode="decimal" value={f.weightKg} onChange={(e) => set("weightKg", e.target.value.replace(/[^\d.]/g, ""))} placeholder="예: 4.2" />
          {err("weightKg")}
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="pf-memo">메모</label>
        <textarea id="pf-memo" className="input" rows={3} maxLength={300} value={f.memo} onChange={(e) => set("memo", e.target.value)} placeholder="성격, 좋아하는 간식, 다니는 병원 등" />
      </div>

      {msg && <div className="notice" role="status"><Icon name="info" size={16} /><span>{msg}</span></div>}

      <div className="pet-form__actions">
        <button className="btn btn--primary" disabled={busy || uploading}>{busy ? "저장 중…" : pet ? "고친 내용 저장" : "반려동물 등록"}</button>
        <button type="button" className="btn btn--ghost" onClick={() => router.back()}>취소</button>
        {pet && <button type="button" className="btn btn--danger" onClick={() => void remove()} disabled={busy}>프로필 지우기</button>}
      </div>
    </form>
  );
}
