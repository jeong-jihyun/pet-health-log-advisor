"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import { useSession } from "@/lib/session";

export default function AccountCard() {
  const { user, loading, logout, reload, pets } = useSession();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) return <div className="card empty">불러오는 중…</div>;
  if (!user) return (
    <div className="card row">
      <span className="ico ico--sand avatar"><Icon name="user" size={22} /></span>
      <div className="grow"><div className="bold">로그인하지 않았어요</div><div className="muted">로그인하면 기록이 계정에 저장돼요</div></div>
      <Link href="/login?next=/profile" className="btn btn--primary btn--sm">로그인</Link>
    </div>
  );

  async function saveName() {
    setBusy(true);
    const r = await fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    setBusy(false);
    if (r.ok) { await reload(); setEditing(false); }
  }

  return (
    <div className="card">
      <div className="row">
        {user.image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={user.image} alt="" className="avatar avatar--img" referrerPolicy="no-referrer" />
          : <span className="ico ico--sand avatar"><Icon name="user" size={22} /></span>}
        <div className="grow">
          {editing ? (
            <form className="row" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); void saveName(); }}>
              <input className="input input--sm" value={name} maxLength={30} onChange={(e) => setName(e.target.value)} autoFocus aria-label="보호자 이름" />
              <button className="btn btn--primary btn--sm" disabled={busy || !name.trim()}>저장</button>
            </form>
          ) : (
            <>
              <div className="bold ellipsis">{user.name ?? "보호자님"}</div>
              <div className="muted ellipsis">{user.email ?? "메일 정보 없음"} · 반려동물 {pets.length}마리</div>
            </>
          )}
        </div>
        {!editing && <button type="button" className="link" style={{ border: 0, background: "none" }} onClick={() => { setName(user.name ?? ""); setEditing(true); }}>이름 바꾸기</button>}
      </div>
      <button type="button" className="btn btn--ghost btn--sm" style={{ marginTop: 14 }} onClick={() => void logout()}>로그아웃</button>
    </div>
  );
}
