"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon from "./Icon";
import { ConfirmButton } from "./Orders";
import { useSession } from "@/lib/session";
import { send } from "@/lib/care-client";
import { COMMENT_MAX, type Comment, type Reply } from "@/lib/comments";

const when = (s: string) => new Intl.DateTimeFormat("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(s));
const msgOf = (e: unknown) => {
  const x = e as { status?: number; message?: string };
  return x.status === 401 ? "로그인이 풀렸어요. 다시 로그인해 주세요." : /[가-힣]/.test(x.message ?? "") ? x.message! : "저장하지 못했어요. 다시 눌러 주세요.";
};

/** 글 쓰는 칸: 새 댓글·답글·고치기에 함께 쓴다 */
function Writer({ label, start = "", startSecret = false, withSecret, lockSecret, submit, cancel, note }:
  { label: string; start?: string; startSecret?: boolean; withSecret?: boolean; lockSecret?: boolean; submit: (body: string, secret: boolean) => Promise<void>; cancel?: () => void; note?: string }) {
  const [body, setBody] = useState(start);
  const [secret, setSecret] = useState(startSecret);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    if (!body.trim()) { setErr("내용을 적어 주세요."); return; }
    setBusy(true); setErr("");
    try { await submit(body, secret); setBody(""); setSecret(false); } catch (e) { setErr(msgOf(e)); } finally { setBusy(false); }
  }
  return (
    <div className="cmt-write">
      <textarea className="input" rows={2} maxLength={COMMENT_MAX} aria-label={label} value={body} onChange={(e) => setBody(e.target.value)}
        placeholder={secret ? "나와 판매자만 볼 수 있어요" : label === "답글" ? "답글을 적어 주세요" : "상품이 궁금하면 물어보세요"} />
      {note && <p className="muted">{note}</p>}
      {err && <p className="field-error" role="alert">{err}</p>}
      <div className="cmt-write__row">
        {withSecret && (
          <button type="button" role="switch" aria-checked={secret} className="cmt-secret" disabled={lockSecret} onClick={() => setSecret(!secret)}>
            <span className={`switch${secret ? " is-on" : ""}`} aria-hidden /> <Icon name="lock" size={14} /> 비밀글
          </button>
        )}
        <span className="muted cmt-count">{[...body].length}/{COMMENT_MAX}</span>
        {cancel && <button type="button" className="btn btn--ghost btn--sm" onClick={cancel}>취소</button>}
        <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => void go()}>{busy ? "저장 중…" : label === "고치기" ? "저장" : "등록"}</button>
      </div>
      {lockSecret && <p className="muted">답글이 달린 비밀글은 공개로 바꿀 수 없어요.</p>}
    </div>
  );
}

function Head({ c, secret }: { c: Reply; secret?: boolean }) {
  return (
    <div className="cmt__head">
      {c.seller ? <span className="mini-tag mini-tag--sage">판매자</span> : <b>{c.author}</b>}
      {c.mine && <span className="mini-tag mini-tag--plain">내 글</span>}
      {secret && <span className="mini-tag mini-tag--rose">비밀글</span>}
      <small className="muted">{when(c.createdAt)}{c.edited ? " · 고침" : ""}</small>
    </div>
  );
}

/** 댓글 하나와 답글들 */
export function CommentThread({ c, reload }: { c: Comment; reload: () => Promise<void> }) {
  const [open, setOpen] = useState<string | null>(null); // "reply" 또는 고치는 글 번호
  const [err, setErr] = useState("");
  const remove = async (id: string) => { setErr(""); try { await send(`/api/comments/${id}`, "DELETE"); await reload(); } catch (e) { setErr(msgOf(e)); } };
  const edit = (id: string) => async (body: string, secret: boolean) => { await send(`/api/comments/${id}`, "PATCH", { body, secret }); await reload(); setOpen(null); };
  const tools = (x: Reply, reply: boolean) => (reply || x.canEdit || x.canDelete) && (
    <div className="cmt__tools">
      {reply && <button type="button" className="link" onClick={() => setOpen(open === "reply" ? null : "reply")}>답글</button>}
      {x.canEdit && <button type="button" className="link" onClick={() => setOpen(x.id)}>고치기</button>}
      {x.canDelete && <ConfirmButton label="지우기" confirm="지울까요?" onYes={() => void remove(x.id)} />}
    </div>
  );
  return (
    <li className="cmt">
      {c.deleted ? <p className="muted cmt__off">지워진 댓글이에요.</p>
        : c.hidden ? <><Head c={c} secret /><p className="muted cmt__off"><Icon name="lock" size={14} /> 비밀글이에요. 쓴 사람과 판매자만 볼 수 있어요.</p></>
        : open === c.id ? <Writer label="고치기" start={c.body} startSecret={c.secret} withSecret lockSecret={c.lockSecret} submit={edit(c.id)} cancel={() => setOpen(null)} />
        : <><Head c={c} secret={c.secret} /><p className="cmt__body">{c.body}</p>{tools(c, c.canReply)}</>}
      {c.replies.length > 0 && (
        <ul className="cmt__replies">{c.replies.map((r) => (
          <li key={r.id}>{open === r.id ? <Writer label="고치기" start={r.body} submit={edit(r.id)} cancel={() => setOpen(null)} />
            : <><Head c={r} /><p className="cmt__body">{r.body}</p>{tools(r, false)}</>}</li>
        ))}</ul>
      )}
      {open === "reply" && <Writer label="답글" cancel={() => setOpen(null)} note={c.secret ? "비밀글의 답글도 쓴 사람과 판매자만 볼 수 있어요." : undefined}
        submit={async (body) => { await send("/api/comments", "POST", { parentId: c.id, body }); await reload(); setOpen(null); }} />}
      {err && <p className="field-error" role="alert">{err}</p>}
    </li>
  );
}

/** 상품 상세 아래 댓글 */
export default function Comments({ productId }: { productId: string }) {
  const { user, loading } = useSession();
  const [list, setList] = useState<Comment[] | null>(null);
  const [fail, setFail] = useState(false);
  const box = useRef<HTMLElement>(null);
  const uid = user?.id;
  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/comments?product=${encodeURIComponent(productId)}`, { cache: "no-store" });
      if (!r.ok) throw new Error();
      setList((await r.json()).comments ?? []); setFail(false);
    } catch { setFail(true); }
  }, [productId]);
  useEffect(() => {
    let alive = true;
    void Promise.resolve().then(() => { if (alive) return load(); });
    return () => { alive = false; };
  }, [load, uid]);
  // 알림에서 들어온 경우, 댓글이 그려진 뒤 그 자리로 한 번 내려간다
  const ready = list != null && !loading;
  useEffect(() => {
    if (ready && window.location.hash === "#comments") box.current?.scrollIntoView({ block: "start" });
  }, [ready]);
  return (
    <section className="cmts" id="comments" ref={box} aria-label="댓글">
      <h4>댓글 <span className="muted">{list ? list.reduce((n, c) => n + (c.deleted ? 0 : 1) + c.replies.length, 0) : ""}</span></h4>
      {loading ? null : user
        ? <Writer label="댓글" withSecret note="전화번호·주소 같은 개인정보는 비밀글로 남겨 주세요." submit={async (body, secret) => { await send("/api/comments", "POST", { productId, body, secret }); await load(); }} />
        : <Link href={`/login?next=${encodeURIComponent(`/shop/p/${productId}`)}`} className="btn btn--ghost btn--sm btn--block">로그인하고 댓글 쓰기</Link>}
      {fail ? <div className="empty">댓글을 불러오지 못했어요. <button type="button" className="link" onClick={() => void load()}>다시 불러오기</button></div>
        : list == null ? <div className="empty">불러오는 중…</div>
        : list.length === 0 ? <div className="empty">아직 댓글이 없어요. 첫 댓글을 남겨 보세요.</div>
        : <ul className="cmt-list">{list.map((c) => <CommentThread key={c.id} c={c} reload={load} />)}</ul>}
    </section>
  );
}
