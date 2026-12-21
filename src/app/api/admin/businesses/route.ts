import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needAdmin } from "@/lib/roles";
import { rowToBusiness, validateBusiness } from "@/lib/business";
import { notifyEmails } from "@/lib/notify";

export async function GET() {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const rows = await r.sql`SELECT * FROM businesses ORDER BY created_at DESC`;
  return json({ businesses: rows.map((x) => rowToBusiness(x, true)) });
}

// 운영자가 업체를 등록·초대: 담당자 메일로 로그인하면 업체 화면이 열린다
export async function POST(req: NextRequest) {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const v = validateBusiness(await req.json().catch(() => ({})));
  if (Object.keys(v.errors).length) return json({ error: "invalid", errors: v.errors }, 400);
  const b = v.value;
  const rows = await r.sql`INSERT INTO businesses (name, kind, postcode, address, address_detail, phone, hours, owner_email, active)
    VALUES (${b.name}, ${b.kind}, ${b.postcode}, ${b.address}, ${b.addressDetail}, ${b.phone}, ${b.hours}, ${b.ownerEmail}, ${b.active}) RETURNING *`;
  await notifyEmails([b.ownerEmail], { title: `${b.name} 업체 계정이 만들어졌어요`, body: "이 메일 주소로 PAWNOTE Care에 로그인하면 '업체 화면'에서 예약 신청을 받을 수 있어요.", link: "/partner" });
  return json({ business: rowToBusiness(rows[0], true) }, 201);
}
