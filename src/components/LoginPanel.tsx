"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Icon from "./Icon";
import { useSession } from "@/lib/session";

type Ready = { db: boolean; google: boolean; kakao: boolean; naver: boolean; email: boolean };

const ERRORS: Record<string, string> = {
  not_ready: "이 로그인 방식은 아직 연결 중이에요.",
  cancelled: "로그인을 취소했어요.",
  state: "로그인 시간이 지났어요. 다시 시도해 주세요.",
  failed: "로그인에 실패했어요. 잠시 뒤 다시 시도해 주세요.",
  unknown: "알 수 없는 로그인 방식이에요.",
};

const SEND_ERR: Record<string, string> = {
  invalid_email: "메일 주소를 다시 확인해 주세요.",
  too_soon: "번호는 1분에 한 번만 보낼 수 있어요.",
  mail_failed: "메일을 보내지 못했어요. 잠시 뒤 다시 시도해 주세요.",
  not_ready: "메일 로그인은 아직 연결 중이에요.",
};

const VERIFY_ERR: Record<string, string> = {
  expired: "번호 시간이 지났어요. 번호를 다시 받아 주세요.",
  too_many: "5번 틀려서 잠겼어요. 번호를 다시 받아 주세요.",
  invalid: "6자리 번호를 적어 주세요.",
};

export default function LoginPanel() {
  const sp = useSearchParams();
  const router = useRouter();
  const { user, reload } = useSession();
  const next = sp.get("next") ?? "/";
  const [ready, setReady] = useState<Ready | null>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(ERRORS[sp.get("error") ?? ""] ?? null);

  useEffect(() => {
    fetch("/api/auth/providers").then((r) => r.json()).then(setReady).catch(() => setReady({ db: false, google: false, kakao: false, naver: false, email: false }));
  }, []);

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  async function sendCode() {
    setBusy(true); setMsg(null);
    const r = await fetch("/api/auth/email/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setStep("code"); setMsg(`${email}로 6자리 번호를 보냈어요. 10분 안에 적어 주세요. 받은편지함에 없으면 스팸함·전체보관함에서 "PAWNOTE"로 찾아 주세요.`); }
    else setMsg(SEND_ERR[j.error] ?? "잠시 뒤 다시 시도해 주세요.");
  }

  async function verify() {
    setBusy(true); setMsg(null);
    const r = await fetch("/api/auth/email/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { await reload(); return; }
    if (j.error === "wrong") setMsg(`번호가 맞지 않아요. ${j.left}번 더 시도할 수 있어요.`);
    else setMsg(VERIFY_ERR[j.error] ?? "잠시 뒤 다시 시도해 주세요.");
  }

  const href = (p: string) => `/api/auth/${p}/start?next=${encodeURIComponent(next)}`;
  const anySocial = ready && (ready.google || ready.kakao || ready.naver);

  return (
    <div className="login">
      <div className="eyebrow">WELCOME</div>
      <h1 className="headline">로그인하고<br /><span>우리 아이 기록</span>을 시작해요</h1>
      <p className="muted" style={{ marginTop: -8 }}>한 번 로그인하면 이 기기에서 1년 동안 유지돼요.</p>

      {msg && <div className="notice" role="status"><Icon name="info" size={16} /><span>{msg}</span></div>}

      {ready === null ? (
        <div className="empty">로그인 방법을 불러오는 중…</div>
      ) : (
        <>
          <div className="login__social">
            {ready.kakao && <a className="social social--kakao" href={href("kakao")}>카카오로 시작하기</a>}
            {ready.naver && <a className="social social--naver" href={href("naver")}>네이버로 시작하기</a>}
            {ready.google && <a className="social social--google" href={href("google")}>구글로 시작하기</a>}
          </div>

          {ready.email && (
            <div className="card login__mail">
              {anySocial && <div className="login__or"><span>또는 메일로</span></div>}
              {step === "email" ? (
                <form onSubmit={(e) => { e.preventDefault(); void sendCode(); }}>
                  <label className="field-label" htmlFor="login-email">메일 주소</label>
                  <input id="login-email" className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
                  <button className="btn btn--primary btn--block" disabled={busy || !email}>{busy ? "보내는 중…" : "로그인 번호 받기"}</button>
                </form>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); void verify(); }}>
                  <label className="field-label" htmlFor="login-code">메일로 받은 6자리 번호</label>
                  <input id="login-code" className="input input--code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" required />
                  <button className="btn btn--primary btn--block" disabled={busy || code.length !== 6}>{busy ? "확인 중…" : "로그인"}</button>
                  <div className="login__links">
                    <button type="button" className="link" onClick={() => { setStep("email"); setCode(""); setMsg(null); }}>메일 다시 적기</button>
                    <button type="button" className="link" onClick={() => void sendCode()} disabled={busy}>번호 다시 받기</button>
                  </div>
                </form>
              )}
            </div>
          )}

          {!ready.db || !(anySocial || ready.email) ? (
            <div className="notice"><Icon name="info" size={16} /><span>로그인 연결을 준비하고 있어요. 그동안 예시 화면을 둘러볼 수 있어요.</span></div>
          ) : null}
        </>
      )}

      <p className="muted login__foot">
        기록은 로그인한 본인 계정에서만 볼 수 있어요. <Link href="/profile" className="link">이용 안내 보기</Link>
      </p>
    </div>
  );
}
