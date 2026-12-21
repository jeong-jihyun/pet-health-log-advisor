import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid } from "@/lib/pet-access";
import { needBusiness } from "@/lib/roles";
import { notifyUsers } from "@/lib/notify";

type Ctx = { params: Promise<{ id: string }> };
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// 업체: 확정 / 거절 / 다른 시간 제안(날짜·시간을 바꿔 확정 요청) / 진료 완료
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const r = await needBusiness(); if ("error" in r) return r.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "not_found" }, 404);
  const { action, reply, date, time } = await req.json().catch(() => ({}));
  const rows = await r.sql`SELECT s.*, b.name AS biz FROM schedules s JOIN businesses b ON b.id = s.business_id
    WHERE s.id = ${id} AND s.business_id = ANY(${r.businessIds}::uuid[])`;
  const s = rows[0];
  if (!s) return json({ error: "not_found" }, 404);
  const msg = String(reply ?? "").trim().slice(0, 200);
  let status: string, title: string;
  if (action === "confirm") { status = "planned"; title = `${s.biz} 예약이 확정됐어요`; }
  else if (action === "reject") { status = "cancelled"; title = `${s.biz} 예약이 거절됐어요`; }
  else if (action === "done") { status = "done"; title = `${s.biz} 방문이 완료 처리됐어요`; }
  else if (action === "propose") {
    if (!DATE.test(String(date)) || !TIME.test(String(time))) return json({ error: "invalid", message: "제안할 날짜·시간을 골라 주세요." }, 400);
    await r.sql`UPDATE schedules SET date = ${date}, time = ${time}, status = 'requested', reply = ${msg || "다른 시간을 제안드려요."} WHERE id = ${id}`;
    await notifyUsers([String(s.user_id)], { title: `${s.biz}에서 다른 시간을 제안했어요`, body: `${date} ${time} ${msg}`.trim(), link: "/bookings" });
    return json({ ok: true });
  } else return json({ error: "invalid" }, 400);
  await r.sql`UPDATE schedules SET status = ${status}, reply = ${msg} WHERE id = ${id}`;
  await notifyUsers([String(s.user_id)], { title, body: `${String(s.date).slice(0, 10)} ${s.time} ${msg}`.trim(), link: "/bookings" });
  return json({ ok: true });
}
