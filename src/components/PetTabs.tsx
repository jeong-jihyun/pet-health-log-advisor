"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import BookingRow from "./BookingRow";
import { bookings } from "@/lib/demo";

const TABS = [
  { id: "overview", label: "한눈에" },
  { id: "health", label: "건강 기록" },
  { id: "routine", label: "루틴" },
  { id: "gallery", label: "앨범" },
] as const;

export default function PetTabs({ petId }: { petId: string }) {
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
            <div className="status tone-sage"><span className="ico ico--sage"><Icon name="heart" size={18} /></span>컨디션 기록</div>
            <div className="status tone-blue"><span className="ico ico--blue"><Icon name="syringe" size={18} /></span>예방접종</div>
            <div className="status tone-sand"><span className="ico ico--sand"><Icon name="scale" size={18} /></span>체중 변화</div>
            <div className="status tone-lav"><span className="ico ico--lav"><Icon name="activity" size={18} /></span>활동</div>
          </div>
          <div className="section-head">
            <h2>다음 케어 일정</h2>
            <Link href="/bookings" className="link">예약 <Icon name="chevron" size={14} /></Link>
          </div>
          {mine.length ? mine.map((b) => <BookingRow key={b.id} b={b} />) : <div className="card empty">예정된 일정이 없어요.</div>}
        </>
      )}

      {tab === "health" && (
        <>
          <div className="list">
            <div className="list-item"><span className="ico ico--sand"><Icon name="scale" size={18} /></span><div className="grow"><b>체중</b><div className="muted">보호자가 잰 몸무게 기록</div></div><div className="right">3단계<small>연결 예정</small></div></div>
            <div className="list-item"><span className="ico ico--sage"><Icon name="heart" size={18} /></span><div className="grow"><b>컨디션·증상</b><div className="muted">식사·배변·구토 등 관찰 기록</div></div><div className="right">3단계<small>연결 예정</small></div></div>
            <div className="list-item"><span className="ico ico--blue"><Icon name="syringe" size={18} /></span><div className="grow"><b>예방접종</b><div className="muted">접종일·다음 접종일</div></div><div className="right">3단계<small>연결 예정</small></div></div>
          </div>
          <div className="notice notice--warn">
            <Icon name="alert" size={16} />
            <span>숨쉬기 힘들어하거나 경련·쓰러짐이 보이면 기록보다 먼저 동물병원에 연락하세요. 이 서비스는 진단·처방을 하지 않습니다.</span>
          </div>
        </>
      )}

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
