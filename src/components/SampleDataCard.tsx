"use client";
import { useState } from "react";
import Icon from "./Icon";
import { useSession } from "@/lib/session";
import { localToday } from "@/lib/care";

/** 내 정보 > 시험 데이터 넣기·지우기 (로그인했을 때만) */
export default function SampleDataCard() {
  const { user, pets, reload } = useSession();
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [msg, setMsg] = useState("");
  const count = pets.filter((p) => p.sample).length;
  if (!user) return null;

  async function fill() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/sample", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ today: localToday() }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? `반려동물 ${j.pets}마리, 건강 기록 ${j.health}개, 일정 ${j.schedules}개, 루틴 ${j.routines}개, 사진 ${j.photos}장, 장바구니 ${j.cart}개를 넣었어요.`
      : j.error === "limit" ? "반려동물이 20마리를 넘게 돼서 넣지 못했어요." : j.error === "exists" ? "이미 시험 데이터가 있어요." : "넣지 못했어요. 잠시 뒤 다시 해 주세요.");
    await reload(); setBusy(false);
  }
  async function clear() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/sample", { method: "DELETE" });
    setMsg(r.ok ? "시험 데이터를 모두 지웠어요. 직접 등록한 반려동물은 그대로예요." : "지우지 못했어요. 잠시 뒤 다시 해 주세요.");
    await reload(); setBusy(false); setAsk(false);
  }

  return (
    <div className="card sample-card">
      <div className="row">
        <span className="ico ico--blue"><Icon name="note" size={18} /></span>
        <div className="grow">
          <b>시험 데이터</b>
          <div className="muted">{count ? `시험 반려동물 ${count}마리가 들어 있어요. 목록에 '시험' 표시가 붙어 있어요.`
            : "반려동물 4마리와 건강 기록·일정·루틴·사진·장바구니를 한 번에 넣어요. 언제든 한 번에 지울 수 있어요."}</div>
        </div>
      </div>
      {msg && <div className="notice" role="status"><Icon name="info" size={16} /><span>{msg}</span></div>}
      <div className="sample-card__actions">
        {count === 0
          ? <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={fill}>{busy ? "넣는 중…" : "시험 데이터 넣기"}</button>
          : ask
            ? <><button type="button" className="btn btn--danger btn--sm" disabled={busy} onClick={clear}>{busy ? "지우는 중…" : "네, 지울게요"}</button>
                <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => setAsk(false)}>그만두기</button></>
            : <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAsk(true)}>시험 데이터 지우기</button>}
      </div>
    </div>
  );
}
