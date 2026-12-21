import { json } from "@/lib/http";
import { needBusiness } from "@/lib/roles";
import { rowToBusiness } from "@/lib/business";

// 업체 담당자: 우리 업체로 들어온 예약 신청
export async function GET() {
  const r = await needBusiness(); if ("error" in r) return r.error;
  const biz = await r.sql`SELECT * FROM businesses WHERE id = ANY(${r.businessIds}::uuid[])`;
  const rows = await r.sql`SELECT s.*, p.name AS pet_name, p.species, u.name AS user_name, u.email AS user_email
    FROM schedules s JOIN pets p ON p.id = s.pet_id JOIN users u ON u.id = s.user_id
    WHERE s.business_id = ANY(${r.businessIds}::uuid[]) ORDER BY s.date ASC, s.time ASC LIMIT 500`;
  return json({
    businesses: biz.map((b) => rowToBusiness(b)),
    bookings: rows.map((x) => ({
      id: String(x.id), businessId: String(x.business_id), kind: String(x.kind), date: String(x.date).slice(0, 10), time: String(x.time),
      status: String(x.status), note: String(x.note), reply: String(x.reply ?? ""), petName: String(x.pet_name), species: String(x.species),
      customer: String(x.user_name ?? x.user_email ?? "보호자"),
    })),
  });
}
