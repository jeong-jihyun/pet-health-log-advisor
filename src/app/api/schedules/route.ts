import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid, needUser } from "@/lib/pet-access";
import { rowToSchedule, validateSchedule } from "@/lib/care";

export async function GET() {
  const r = await needUser();
  if ("error" in r) return r.error;
  const rows = await r.sql`SELECT * FROM schedules WHERE user_id = ${r.me.id} ORDER BY date ASC, time ASC LIMIT 500`;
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
  const rows = await r.sql`INSERT INTO schedules (user_id, pet_id, kind, place, date, time, status, note)
    VALUES (${r.me.id}, ${s.petId}, ${s.kind}, ${s.place}, ${s.date}, ${s.time}, ${s.status}, ${s.note}) RETURNING *`;
  return json({ schedule: rowToSchedule(rows[0]) }, 201);
}
