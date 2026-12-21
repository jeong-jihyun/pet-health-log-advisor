import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { json } from "@/lib/http";
import { notifyUsers } from "@/lib/notify";
import { KIND_LABEL, type ScheduleKind } from "@/lib/care";

// 매일 아침(Vercel Cron): 내일 일정, 3일 안 예방접종 예정일, 오늘 할 루틴을 알린다. 같은 알림은 한 번만.
export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret || auth !== `Bearer ${secret}`) return json({ error: "forbidden" }, 403);
  const sql = await db();
  const kst = new Date(Date.now() + 9 * 3600 * 1000);
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const today = ymd(kst), tomorrow = ymd(new Date(kst.getTime() + 86400000)), in3 = ymd(new Date(kst.getTime() + 3 * 86400000));
  let sent = 0;
  const sch = await sql`SELECT s.id, s.user_id, s.kind, s.time, s.place, p.name FROM schedules s JOIN pets p ON p.id = s.pet_id
    WHERE s.date = ${tomorrow} AND s.status IN ('planned', 'requested')`;
  for (const s of sch) {
    await notifyUsers([String(s.user_id)], { title: `내일 ${s.name} ${KIND_LABEL[s.kind as ScheduleKind]} 일정이 있어요`, body: `${s.time} ${s.place}`.trim(), link: "/bookings", dedupe: `sch-${s.id}-${tomorrow}` });
    sent++;
  }
  const vac = await sql`SELECT DISTINCT ON (h.pet_id, h.next_vaccine) h.pet_id, h.user_id, h.next_vaccine, h.vaccine, p.name
    FROM health_entries h JOIN pets p ON p.id = h.pet_id WHERE h.next_vaccine BETWEEN ${today} AND ${in3}`;
  for (const v of vac) {
    const d = String(v.next_vaccine).slice(0, 10);
    await notifyUsers([String(v.user_id)], { title: `${v.name} 예방접종 예정일이 다가와요`, body: `${d} ${v.vaccine}`.trim(), link: `/pets/${v.pet_id}`, dedupe: `vac-${v.pet_id}-${d}` });
    sent++;
  }
  const rt = await sql`SELECT r.user_id, count(*)::int AS n FROM routines r WHERE r.repeat = 'daily' GROUP BY r.user_id`;
  for (const x of rt) {
    await notifyUsers([String(x.user_id)], { title: `오늘 돌봄 루틴 ${x.n}개`, body: "다 하면 '오늘 했어요'를 눌러 주세요.", link: "/pets", dedupe: `routine-${today}` });
    sent++;
  }
  return json({ ok: true, sent });
}
