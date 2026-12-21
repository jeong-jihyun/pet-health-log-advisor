"use client";
import { useState } from "react";
import { useQueryParam } from "@/lib/care-client";
import Link from "next/link";
import Icon from "./Icon";
import { weightText } from "@/lib/format";
import { UpcomingSchedules } from "./Schedules";
import { GalleryTab, RoutineTab } from "./PetExtras";
import HealthTab, { useHealth } from "./HealthTab";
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
  type TabId = (typeof TABS)[number]["id"];
  // ?tab=health 처럼 주소로 들어오면 그 탭을 먼저 연다(서비스 화면의 예방접종·건강 기록 카드)
  const qTab = useQueryParam("tab");
  const [picked, setTab] = useState<TabId | null>(null);
  const tab: TabId = picked ?? (TABS.some((x) => x.id === qTab) ? (qTab as TabId) : "overview");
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
            <button type="button" className="status tone-sand" onClick={() => setTab("health")}><span className="ico ico--sand"><Icon name="scale" size={18} /></span>체중<small>{lastW ? weightText(lastW.weightKg!) : "기록하기"}</small></button>
            <button type="button" className="status tone-lav" onClick={() => setTab("routine")}><span className="ico ico--lav"><Icon name="activity" size={18} /></span>활동<small>루틴</small></button>
          </div>
          <div className="section-head">
            <h2>다음 케어 일정</h2>
            <Link href="/bookings" className="link">예약 <Icon name="chevron" size={14} /></Link>
          </div>
          <UpcomingSchedules petId={petId} />
        </>
      )}

      {tab === "health" && <HealthTab petId={petId} petName={petName} h={h} />}

      {tab === "routine" && <RoutineTab petId={petId} />}

      {tab === "gallery" && <GalleryTab petId={petId} petName={petName} />}
    </>
  );
}
