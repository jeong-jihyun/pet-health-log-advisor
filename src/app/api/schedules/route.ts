import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid, needUser } from "@/lib/pet-access";
import { rowToSchedule, validateSchedule, KIND_LABEL } from "@/lib/care";
import { notifyEmails } from "@/lib/notify";

export async function GET() {
  const r = await needUser();
  if ("error" in r) return r.error;
  const rows = await r.sql`SELECT s.*, b.name AS business_name FROM schedules s LEFT JOIN businesses b ON b.id = s.business_id
    WHERE s.user_id = ${r.me.id} ORDER BY s.date ASC, s.time ASC LIMIT 500`;
  return json({ schedules: rows.map(rowToSchedule) });
}

// 예약 신청은 실제 업체로 보내지 않는 모의 기능: 내 일정에 '신청' 상태로만 저장
export async function POST(req: NextRequest) {
  const r = await needUser();
  if ("error" in r) return r.error;
  const v = validateSchedule(await req.json().catch(() => ({})));
  if (!v.ok) return json({ error: "invalid", errors: v.errors }, 400);
  const s = v.value;
  if (!isUuid(s.petId)) return json({ error: "invalid", errors: { petId: "반려동물을 골라 주세요." } }, 400);
  const own = await r.sql`SELECT id FROM pets WHERE id = ${s.petId} AND user_id = ${r.me.id}`;
  if (!own[0]) return json({ error: "invalid", errors: { petId: "반려동물을 골라 주세요." } }, 400);
  // 업체를 고르면 그 업체로 예약 신청이 들어간다
  let biz: Record<string, unknown> | null = null;
  if (s.businessId) {
    if (!isUuid(s.businessId)) return json({ error: "invalid", errors: { businessId: "업체를 다시 골라 주세요." } }, 400);
    biz = (await r.sql`SELECT * FROM businesses WHERE id = ${s.businessId} AND active`)[0] ?? null;
    if (!biz) return json({ error: "invalid", errors: { businessId: "업체를 다시 골라 주세요." } }, 400);
  }
  const place = biz ? String(biz.name) : s.place;
  const rows = await r.sql`INSERT INTO schedules (user_id, pet_id, kind, place, date, time, status, note, business_id)
    VALUES (${r.me.id}, ${s.petId}, ${s.kind}, ${place}, ${s.date}, ${s.time}, ${s.status}, ${s.note}, ${s.businessId}) RETURNING *`;
  if (biz) await notifyEmails([String(biz.owner_email)], { title: "새 예약 신청이 들어왔어요", body: `${KIND_LABEL[s.kind]} · ${s.date} ${s.time}`, link: "/partner" });
  return json({ schedule: rowToSchedule({ ...rows[0], business_name: biz?.name ?? null }) }, 201);
}
