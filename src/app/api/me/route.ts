import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { json } from "@/lib/http";
import type { NextRequest } from "next/server";
import { del } from "@vercel/blob";
import { rolesOf } from "@/lib/roles";

export async function GET() {
  try {
    const user = await currentUser();
    if (!user) return json({ user: null });
    const roles = await rolesOf(user);
    const sql = await db();
    const pref = await sql`SELECT notify_mail, notify_wish FROM users WHERE id = ${user.id}`;
    return json({ user: { ...user, admin: roles.admin, partner: roles.businessIds.length > 0, notifyMail: !!pref[0]?.notify_mail, notifyWish: !!pref[0]?.notify_wish } });
  } catch (e) {
    console.error("me", e);
    return json({ user: null, error: "server" }, 500);
  }
}

// 보호자 이름 바꾸기
export async function PATCH(req: NextRequest) {
  const me = await currentUser();
  if (!me) return json({ error: "login" }, 401);
  const b = await req.json().catch(() => ({}));
  const sql = await db();
  if (typeof b.notifyMail === "boolean") await sql`UPDATE users SET notify_mail = ${b.notifyMail} WHERE id = ${me.id}`;
  if (typeof b.notifyWish === "boolean") await sql`UPDATE users SET notify_wish = ${b.notifyWish} WHERE id = ${me.id}`;
  if (b.name !== undefined) {
    const v = String(b.name ?? "").trim().slice(0, 30);
    if (!v) return json({ error: "invalid" }, 400);
    await sql`UPDATE users SET name = ${v} WHERE id = ${me.id}`;
  }
  return json({ ok: true });
}

// 회원 탈퇴: 계정과 모든 기록·사진을 지운다(결제된 주문 기록은 법정 보관을 위해 주문표에서 이름만 지움)
export async function DELETE() {
  const me = await currentUser();
  if (!me) return json({ error: "login" }, 401);
  const sql = await db();
  const photos = await sql`SELECT url FROM pet_photos WHERE user_id = ${me.id} UNION SELECT photo_url AS url FROM pets WHERE user_id = ${me.id} AND photo_url IS NOT NULL`;
  if (process.env.BLOB_READ_WRITE_TOKEN) for (const p of photos) await del(String(p.url)).catch(() => {});
  await sql`DELETE FROM orders WHERE user_id = ${me.id} AND status = 'pending'`;
  await sql`UPDATE orders SET recipient = '탈퇴 회원', phone = '', postcode = '', address = '', memo = '' WHERE user_id = ${me.id}`;
  const paid = await sql`SELECT count(*)::int AS n FROM orders WHERE user_id = ${me.id}`;
  if (paid[0].n) {
    // 주문 기록이 사용자에 묶여 있어 계정 행은 남기고 개인정보만 지운다
    await sql`DELETE FROM pets WHERE user_id = ${me.id}`;
    await sql`DELETE FROM wishlist WHERE user_id = ${me.id}`;
    await sql`DELETE FROM comments WHERE user_id = ${me.id}`;
    await sql`DELETE FROM sessions WHERE user_id = ${me.id}`;
    await sql`DELETE FROM accounts WHERE user_id = ${me.id}`;
    await sql`UPDATE users SET email = NULL, name = '탈퇴 회원', image = NULL WHERE id = ${me.id}`;
  } else {
    await sql`DELETE FROM users WHERE id = ${me.id}`;
  }
  const res = json({ ok: true });
  res.cookies.set("pn_session", "", { path: "/", maxAge: 0 });
  return res;
}
