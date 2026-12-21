// 알림 보내기: 앱 안 알림함(항상) + 메일(사용자가 켜 둔 경우) + 웹 푸시(구독한 기기)
import { db } from "./db";
import { mailReady, sendMail } from "./mail";

type Msg = { title: string; body?: string; link?: string; dedupe?: string };
const SITE = process.env.PUBLIC_URL || "https://pawnote-care.vercel.app";

export async function notifyUsers(userIds: string[], m: Msg) {
  if (!userIds.length) return;
  const sql = await db();
  for (const uid of [...new Set(userIds)]) {
    const ins = m.dedupe
      ? await sql`INSERT INTO notifications (user_id, title, body, link, dedupe) VALUES (${uid}, ${m.title}, ${m.body ?? ""}, ${m.link ?? ""}, ${m.dedupe}) ON CONFLICT DO NOTHING RETURNING id`
      : await sql`INSERT INTO notifications (user_id, title, body, link) VALUES (${uid}, ${m.title}, ${m.body ?? ""}, ${m.link ?? ""}) RETURNING id`;
    if (!ins[0]) continue; // 이미 보낸 알림
    const u = await sql`SELECT email, notify_mail FROM users WHERE id = ${uid}`;
    if (u[0]?.email && u[0].notify_mail && mailReady()) {
      await sendMail(String(u[0].email), `[PAWNOTE Care] ${m.title}`, `${m.body ?? ""}\n\n${SITE}${m.link ?? "/notifications"}`).catch((e) => console.error("mail", e));
    }
    await pushTo(uid, m).catch((e) => console.error("push", e));
  }
}

export async function notifyEmails(emails: string[], m: Msg) {
  if (!emails.length) return;
  const sql = await db();
  const rows = await sql`SELECT id FROM users WHERE lower(email) = ANY(${emails.map((e) => e.toLowerCase())})`;
  await notifyUsers(rows.map((r) => String(r.id)), m);
  // 아직 가입 안 한 업체·운영자에게는 메일만
  const known = await sql`SELECT lower(email) AS e FROM users WHERE lower(email) = ANY(${emails.map((e) => e.toLowerCase())})`;
  const knownSet = new Set(known.map((r) => String(r.e)));
  if (mailReady()) for (const e of emails) if (!knownSet.has(e.toLowerCase()))
    await sendMail(e, `[PAWNOTE Care] ${m.title}`, `${m.body ?? ""}\n\n${SITE}${m.link ?? ""}`).catch(() => {});
}

export async function notifyAdmins(m: Msg) {
  const sql = await db();
  const rows = await sql`SELECT email FROM admins`;
  await notifyEmails(rows.map((r) => String(r.email)), m);
}

async function pushTo(userId: string, m: Msg) {
  const pub = process.env.VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return;
  const webpush = (await import("web-push")).default;
  webpush.setVapidDetails("mailto:mujuk73@gmail.com", pub, priv);
  const sql = await db();
  const subs = await sql`SELECT endpoint, keys FROM push_subscriptions WHERE user_id = ${userId}`;
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: String(s.endpoint), keys: s.keys as { p256dh: string; auth: string } },
        JSON.stringify({ title: m.title, body: m.body ?? "", url: m.link || "/notifications" }));
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sql`DELETE FROM push_subscriptions WHERE endpoint = ${s.endpoint}`;
    }
  }
}
