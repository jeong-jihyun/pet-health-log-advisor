// 토스페이먼츠: 지금은 시험 모드. 계약 후 Vercel 환경 변수 TOSS_CLIENT_KEY/TOSS_SECRET_KEY만 실 키로 바꾸면 된다.
// 기본값은 토스페이먼츠 문서의 공개 시험 키(결제창 SDK v2, API 개별 연동 키).
export const TOSS_CLIENT_KEY = process.env.TOSS_CLIENT_KEY || "test_ck_D5GePWvyJnrK0W0k6q8gLzN97Eoq";
const SECRET = () => process.env.TOSS_SECRET_KEY || "test_sk_zXLkKEypNArWmo50nX3lmeaxYG5R";
export const tossTestMode = () => !(process.env.TOSS_SECRET_KEY ?? "").startsWith("live_");

async function call(path: string, body: unknown, idem?: string) {
  const r = await fetch(`https://api.tosspayments.com${path}`, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(SECRET() + ":").toString("base64"),
      "Content-Type": "application/json",
      ...(idem ? { "Idempotency-Key": idem } : {}),
    },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, data: j as Record<string, unknown> };
}

export const confirmPayment = (paymentKey: string, orderId: string, amount: number) =>
  call("/v1/payments/confirm", { paymentKey, orderId, amount }, `confirm-${orderId}`);
export const cancelPayment = (paymentKey: string, reason: string) =>
  call(`/v1/payments/${encodeURIComponent(paymentKey)}/cancel`, { cancelReason: reason }, `cancel-${paymentKey}`);
