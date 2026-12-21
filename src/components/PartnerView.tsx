"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import { NeedLogin } from "./LoginGate";
import { useSession } from "@/lib/session";
import { fullAddress } from "@/lib/format";
import { send } from "@/lib/care-client";
import { KIND_LABEL, SCHEDULE_STATUS, timeLabel, type ScheduleKind, type ScheduleStatus } from "@/lib/care";
import { BUSINESS_KIND, type Business } from "@/lib/business";

type Bk = { id: string; businessId: string; kind: string; date: string; time: string; status: string; note: string; reply: string; petName: string; species: string; customer: string };

/** 업체 화면: 들어온 예약 신청을 확정·거절하거나 다른 시간을 제안 */
export default function PartnerView() {
  const { user, loading } = useSession();
  const [data, setData] = useState<{ businesses: Business[]; bookings: Bk[] } | null>(null);
  const [act, setAct] = useState<Bk | null>(null);
  const [reply, setReply] = useState("");
  const [nd, setNd] = useState({ date: "", time: "" });
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<"new" | "planned" | "past">("new");
  const load = () => fetch("/api/partner/bookings", { cache: "no-store" }).then((r) => r.json()).then(setData).catch(() => setData({ businesses: [], bookings: [] }));
  useEffect(() => { if (user?.partner) void load(); }, [user?.partner]);

  async function run(action: string) {
    if (!act) return;
    setErr("");
    try { await send(`/api/partner/bookings/${act.id}`, "PATCH", { action, reply, ...nd }); setAct(null); setReply(""); await load(); }
    catch (e) { setErr((e as { message?: string }).message ?? "처리하지 못했어요."); }
  }
  if (loading) return <div className="empty">불러오는 중…</div>;
  if (!user) return <NeedLogin next="/partner" title="업체 담당자 로그인이 필요해요" />;
  if (!user.partner) return <div className="card empty">운영자가 등록한 업체 담당자 메일로 로그인해야 볼 수 있어요. <Link href="/" className="link">홈으로</Link></div>;
  const bk = data?.bookings ?? [];
  const lists = { new: bk.filter((b) => b.status === "requested"), planned: bk.filter((b) => b.status === "planned"), past: bk.filter((b) => b.status === "done" || b.status === "cancelled") };
  return (
    <div className="narrow">
      {data?.businesses.map((b) => <div key={b.id} className="card biz-card"><b>{b.name}</b><div className="muted">{BUSINESS_KIND[b.kind]} · {b.phone} · {b.hours}<br />{fullAddress(b)}</div></div>)}
      <div className="chips">
        {([["new", "새 신청"], ["planned", "확정됨"], ["past", "지난·취소"]] as const).map(([k, l]) => (
          <button key={k} type="button" className={`chip${tab === k ? " is-active" : ""}`} onClick={() => setTab(k)}>{l} {lists[k].length}</button>
        ))}
      </div>
      {data == null ? <div className="empty">불러오는 중…</div> : lists[tab].length === 0 ? <div className="card empty">해당하는 예약이 없어요.</div> : lists[tab].map((b) => (
        <button key={b.id} type="button" className="card row" onClick={() => { setAct(b); setReply(b.reply); setNd({ date: b.date, time: b.time }); setErr(""); }}>
          <div className="date-box">{Number(b.date.slice(5, 7))}월<b>{Number(b.date.slice(8))}</b></div>
          <div className="grow"><div className="bold">{KIND_LABEL[b.kind as ScheduleKind]} · {b.petName}</div><div className="muted">{timeLabel(b.time)} · {b.customer}{b.note ? ` · ${b.note}` : ""}</div></div>
          <span className={`badge badge--${b.status}`}>{SCHEDULE_STATUS[b.status as ScheduleStatus]}</span>
        </button>
      ))}
      {act && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="예약 처리" onClick={() => setAct(null)}>
          <div className="sheet__panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet__head"><h3>{act.petName} · {act.date} {timeLabel(act.time)}</h3><button type="button" className="icon-btn" onClick={() => setAct(null)}>닫기</button></div>
            <div className="sheet__body">
              <p className="muted">{KIND_LABEL[act.kind as ScheduleKind]} · 보호자 {act.customer}{act.note ? ` · 메모: ${act.note}` : ""}</p>
              <div className="field"><label className="field-label">보호자에게 남길 말</label><input className="input" placeholder="예: 10분 일찍 와 주세요" value={reply} onChange={(e) => setReply(e.target.value)} /></div>
              <div className="field-row field-row--2">
                <div className="field"><label className="field-label">다른 날짜 제안</label><input className="input" type="date" value={nd.date} onChange={(e) => setNd({ ...nd, date: e.target.value })} /></div>
                <div className="field"><label className="field-label">시간</label><input className="input" type="time" value={nd.time} onChange={(e) => setNd({ ...nd, time: e.target.value })} /></div>
              </div>
              {err && <p className="field-error">{err}</p>}
            </div>
            <div className="sheet__actions sheet__actions--wrap">
              {act.status === "requested" && <><button type="button" className="btn btn--danger" onClick={() => run("reject")}>거절</button><button type="button" className="btn btn--ghost" onClick={() => run("propose")}>이 시간으로 제안</button><button type="button" className="btn btn--primary" onClick={() => run("confirm")}>확정</button></>}
              {act.status === "planned" && <><button type="button" className="btn btn--danger" onClick={() => run("reject")}>취소</button><button type="button" className="btn btn--primary" onClick={() => run("done")}>방문 완료</button></>}
              {(act.status === "done" || act.status === "cancelled") && <button type="button" className="btn btn--ghost" onClick={() => setAct(null)}>닫기</button>}
            </div>
          </div>
        </div>
      )}
      <div className="notice"><Icon name="info" size={16} /><span>확정·거절·제안하면 보호자에게 앱 알림(설정에 따라 메일·휴대폰 알림)이 가요.</span></div>
    </div>
  );
}
