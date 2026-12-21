"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import BookingRow from "./BookingRow";
import HealthTab, { useHealth } from "./HealthTab";
import { bookings } from "@/lib/demo";
import { CONDITION_LABEL } from "@/lib/health";

const TABS = [
  { id: "overview", label: "한눈에" },
  { id: "health", label: "건강 기록" },
  { id: "routine", label: "루틴" },
  { id: "gallery", label: "앨범" },
] as const;

export default function PetTabs({ petId, petName }: { petId: string; petName: string }) {
  const h = useHealth(petId);
  const last = h.entries?.length ? h.entries[h.entries.length - 1] : null;
  const lastW = h.entries?.filter((e) => e.weightKg != null).slice(-1)[0];
  const lastV = h.entries?.filter((e) => e.vaccine).slice(-1)[0];
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("overview");
  const mine = bookings.filter((b) => b.petId === petId);
  return (
    <>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab${tab === t.id ? " is-active" : ""}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="status-grid">
            <button type="button" className="status tone-sage" onClick={() => setTab("health")}><span className="ico ico--sage"><Icon name="heart" size={18} /></span>컨디션<small>{last?.condition ? CONDITION_LABEL[last.condition] : "기록하기"}</small></button>
            <button type="button" className="status tone-blue" onClick={() => setTab("health")}><span className="ico ico--blue"><Icon name="syringe" size={18} /></span>예방접종<small>{lastV ? lastV.date.slice(5).replace("-", ".") : "기록하기"}</small></button>
            <button type="button" className="status tone-sand" onClick={() => setTab("health")}><span className="ico ico--sand"><Icon name="scale" size={18} /></span>체중<small>{lastW ? `${lastW.weightKg}kg` : "기록하기"}</small></button>
            <button type="button" className="status tone-lav" onClick={() => setTab("routine")}><span className="ico ico--lav"><Icon name="activity" size={18} /></span>활동<small>루틴</small></button>
          </div>
          <div className="section-head">
            <h2>다음 케어 일정</h2>
            <Link href="/bookings" className="link">예약 <Icon name="chevron" size={14} /></Link>
          </div>
          {mine.length ? mine.map((b) => <BookingRow key={b.id} b={b} />) : <div className="card empty">예정된 일정이 없어요.</div>}
        </>
      )}

      {tab === "health" && <HealthTab petId={petId} petName={petName} h={h} />}

      {tab === "routine" && (
        <div className="list">
          <div className="list-item"><span className="ico ico--sand"><Icon name="sun" size={18} /></span><div className="grow"><b>아침 산책</b><div className="muted">매일 오전 8:00</div></div></div>
          <div className="list-item"><span className="ico ico--sage"><Icon name="bowl" size={18} /></span><div className="grow"><b>식사</b><div className="muted">매일 오전 9:00 · 오후 6:00</div></div></div>
          <div className="list-item"><span className="ico ico--lav"><Icon name="scissors" size={18} /></span><div className="grow"><b>그루밍</b><div className="muted">한 달에 한 번</div></div></div>
        </div>
      )}

      {tab === "gallery" && (
        <div className="card empty">
          <span className="ico ico--blue" style={{ margin: "0 auto 10px" }}><Icon name="image" size={20} /></span>
          소중한 순간을 사진으로 남겨 보세요.<br />사진 올리기는 2단계에서 연결됩니다.
        </div>
      )}
    </>
  );
}
