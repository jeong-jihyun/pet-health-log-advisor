"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { comma, digits, formatPhone } from "@/lib/format";

/** '-'나 ','를 넣어도 커서가 튀지 않게, 커서 오른쪽 숫자 개수를 기억했다가 되돌린다 */
function useCaret(value: string) {
  const ref = useRef<HTMLInputElement>(null);
  const right = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || right.current == null || document.activeElement !== el) return;
    let pos = el.value.length, n = right.current;
    while (pos > 0 && n > 0) { pos--; if (/\d/.test(el.value[pos])) n--; }
    el.setSelectionRange(pos, pos);
    right.current = null;
  }, [value]);
  const mark = (el: HTMLInputElement) => { right.current = digits(el.value.slice(el.selectionStart ?? el.value.length)).length; };
  return { ref, mark };
}

export function PhoneInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const shown = formatPhone(value);
  const { ref, mark } = useCaret(shown);
  return <input ref={ref} id={id} className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="010-0000-0000" maxLength={16}
    value={shown} onChange={(e) => { mark(e.target); onChange(formatPhone(e.target.value)); }} />;
}

/** 금액·수량: 오른쪽부터 세 자리마다 ',' (밖으로는 숫자만 넘긴다) */
export function NumberInput({ id, value, onChange, unit, max = 9 }: { id: string; value: string; onChange: (v: string) => void; unit?: string; max?: number }) {
  const shown = value ? comma(value) : "";
  const { ref, mark } = useCaret(shown);
  return (
    <div className="input-unit">
      <input ref={ref} id={id} className="input input--num" inputMode="numeric" placeholder="0" value={shown}
        onChange={(e) => { mark(e.target); onChange(digits(e.target.value).slice(0, max)); }} />
      {unit && <span>{unit}</span>}
    </div>
  );
}

/** 몸무게: kg·g 단위 고르기(밖으로는 항상 kg) */
export function WeightInput({ id, kg, onChange }: { id: string; kg: string; onChange: (kg: string) => void }) {
  const [unit, setUnit] = useState<"kg" | "g">(kg && Number(kg) < 1 ? "g" : "kg");
  const [text, setText] = useState(() => (kg && Number(kg) < 1 ? String(Math.round(Number(kg) * 1000)) : kg));
  const emit = (t: string, u: "kg" | "g") => onChange(!t || !Number.isFinite(Number(t)) ? t : u === "g" ? String(Number(t) / 1000) : t);
  function pick(u: "kg" | "g") {
    if (u === unit) return;
    const n = Number(text);
    const t = !text || !Number.isFinite(n) ? "" : u === "g" ? String(Math.round(n * 1000)) : String(n / 1000);
    setUnit(u); setText(t); emit(t, u);
  }
  return (
    <div className="input-unit">
      <input id={id} className="input input--num" inputMode="decimal" placeholder={unit === "kg" ? "예: 4.2" : "예: 350"} value={text}
        onChange={(e) => { const t = e.target.value.replace(unit === "kg" ? /[^\d.]/g : /\D/g, ""); setText(t); emit(t, unit); }} />
      <div className="unit-pick" role="group" aria-label="무게 단위">
        {(["kg", "g"] as const).map((u) => <button key={u} type="button" aria-pressed={unit === u} className={unit === u ? "is-active" : ""} onClick={() => pick(u)}>{u}</button>)}
      </div>
    </div>
  );
}

/* ---------- 우편번호 검색 (카카오 우편번호 서비스, 무료·키 없음) ---------- */
type PostData = { zonecode: string; address: string; roadAddress: string; jibunAddress: string; buildingName: string; userSelectedType: "R" | "J" };
type PostcodeCtor = new (o: Record<string, unknown>) => { embed: (el: HTMLElement) => void };
const postcodeCtor = () => {
  const w = window as unknown as { kakao?: { Postcode?: PostcodeCtor }; daum?: { Postcode?: PostcodeCtor } };
  return w.kakao?.Postcode ?? w.daum?.Postcode;
};
function loadPostcode(): Promise<PostcodeCtor> {
  const has = postcodeCtor();
  if (has) return Promise.resolve(has);
  return new Promise((ok, no) => {
    const sc = document.createElement("script");
    const timer = setTimeout(() => no(new Error("timeout")), 10000);
    sc.src = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
    sc.onload = () => { clearTimeout(timer); const C = postcodeCtor(); if (C) ok(C); else no(new Error("postcode")); };
    sc.onerror = () => { clearTimeout(timer); sc.remove(); no(new Error("postcode")); };
    document.head.appendChild(sc);
  });
}

export type Address = { postcode: string; address: string; addressDetail: string };
export function AddressField({ idPrefix, value, onChange, errors }: { idPrefix: string; value: Address; onChange: (a: Address) => void; errors: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  const [manual, setManual] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLInputElement>(null);
  const latest = useRef({ value, onChange });
  useEffect(() => { latest.current = { value, onChange }; });
  useEffect(() => {
    if (!open) return;
    let live = true;
    loadPostcode().then((Postcode) => {
      if (!live || !box.current) return;
      box.current.innerHTML = "";
      new Postcode({
        width: "100%", height: "100%",
        oncomplete: (d: PostData) => {
          const base = d.userSelectedType === "J" ? d.jibunAddress || d.address : d.roadAddress || d.address;
          latest.current.onChange({ ...latest.current.value, postcode: d.zonecode, address: d.buildingName ? `${base} (${d.buildingName})` : base });
          setOpen(false);
          setTimeout(() => detail.current?.focus(), 50);
        },
      }).embed(box.current);
    }).catch(() => { if (live) { setOpen(false); setManual(true); } });
    return () => { live = false; };
  }, [open]);
  const err = errors.postcode ?? errors.address;
  return (
    <div className="field">
      <label className="field-label" htmlFor={`${idPrefix}-zip`}>주소 <em>필수</em></label>
      <div className="zip-row">
        <input id={`${idPrefix}-zip`} className="input" placeholder="우편번호" inputMode="numeric" maxLength={5} readOnly={!manual} value={value.postcode}
          onClick={() => { if (!manual) setOpen(true); }} onChange={(e) => onChange({ ...value, postcode: digits(e.target.value) })} />
        <button type="button" className="btn btn--ghost" onClick={() => setOpen(true)}><Icon name="search" size={16} /> 주소 검색</button>
      </div>
      <input className="input" aria-label="기본 주소" placeholder="주소 검색을 눌러 주세요" readOnly={!manual} value={value.address}
        onClick={() => { if (!manual) setOpen(true); }} onChange={(e) => onChange({ ...value, address: e.target.value })} />
      <input ref={detail} className="input" aria-label="상세 주소" placeholder="상세 주소 (동·호수, 층)" maxLength={60} value={value.addressDetail} onChange={(e) => onChange({ ...value, addressDetail: e.target.value })} />
      {manual && <p className="muted">주소 검색을 불러오지 못했어요. 우편번호와 주소를 직접 적어 주세요.</p>}
      {err && <p className="field-error">{err}</p>}
      {open && (
        <div className="sheet sheet--top" role="dialog" aria-modal="true" aria-label="주소 검색" onClick={(e) => { e.stopPropagation(); setOpen(false); }}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head"><h3>주소 검색</h3><button type="button" className="icon-btn" onClick={() => setOpen(false)}>닫기</button></div>
            <div ref={box} className="postcode-box"><div className="empty">불러오는 중…</div></div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- 사진: 파일 고르기 + 스크린샷 붙여넣기 ---------- */
const named = (b: Blob) => new File([b], "paste.png", { type: b.type || "image/png" });
/** 사진 버튼 묶음. PC는 Ctrl+V, 폰은 '붙여넣기' 버튼으로 복사한 이미지를 바로 올린다 */
export function ImagePick({ onFiles, busy, multiple, label = "사진 올리기", children }: { onFiles: (f: File[]) => void; busy: boolean; multiple?: boolean; label?: string; children?: React.ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const cb = useRef({ onFiles, busy });
  useEffect(() => { cb.current = { onFiles, busy }; });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
      if (!files.length || cb.current.busy) return; // 글자 붙여넣기는 그대로 둔다
      e.preventDefault(); setMsg(""); cb.current.onFiles(files);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, []);
  async function paste() {
    setMsg("");
    if (!navigator.clipboard?.read) { setMsg("이 브라우저는 붙여넣기 버튼을 지원하지 않아요. PC라면 Ctrl+V, 폰이라면 ‘사진 올리기’를 써 주세요."); return; }
    try {
      const files: File[] = [];
      for (const it of await navigator.clipboard.read()) {
        const type = it.types.find((t) => t.startsWith("image/"));
        if (type) files.push(named(await it.getType(type)));
      }
      if (files.length) onFiles(files); else setMsg("복사한 이미지가 없어요. 스크린샷을 먼저 복사해 주세요.");
    } catch { setMsg("붙여넣기를 허용해 주세요. 막혀 있으면 ‘사진 올리기’로 고를 수 있어요."); }
  }
  return (
    <div className="image-pick">
      <input ref={input} type="file" accept="image/*" multiple={multiple} hidden onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) onFiles(f); }} />
      <div className="image-pick__row">
        <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => input.current?.click()}><Icon name="image" size={16} /> {busy ? "올리는 중…" : label}</button>
        <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={paste}>스크린샷 붙여넣기</button>
        {children}
      </div>
      {msg && <p className="field-error" role="status">{msg}</p>}
    </div>
  );
}
