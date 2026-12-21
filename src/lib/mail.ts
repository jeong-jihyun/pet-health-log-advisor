import nodemailer from "nodemailer";

export function mailReady() {
  return Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
}

function transport() {
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "") },
  });
}

/** 일반 알림 메일 */
export async function sendMail(to: string, subject: string, text: string) {
  await transport().sendMail({ from: `"PAWNOTE Care" <${process.env.GMAIL_USER}>`, to, subject, text });
}

export async function sendCodeMail(to: string, code: string) {
  const t = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "") },
  });
  await t.sendMail({
    from: `"PAWNOTE Care" <${process.env.GMAIL_USER}>`,
    to,
    subject: `[PAWNOTE Care] 로그인 번호 ${code}`,
    text: `로그인 번호: ${code}\n\n10분 안에 입력해 주세요. 직접 요청하지 않았다면 이 메일은 무시하셔도 됩니다.`,
    html: `<div style="font-family:sans-serif;max-width:420px;margin:auto;padding:24px;color:#28312D">
      <p style="font-weight:800;font-size:18px">PAWNOTE <span style="color:#B58A60">CARE</span></p>
      <p>아래 번호를 로그인 화면에 입력해 주세요.</p>
      <p style="font-size:32px;font-weight:900;letter-spacing:8px;background:#F8F9F7;border-radius:12px;padding:16px;text-align:center">${code}</p>
      <p style="color:#858D88;font-size:13px">10분 동안만 쓸 수 있어요. 직접 요청하지 않았다면 무시하셔도 됩니다.</p></div>`,
  });
}
