import { db } from "@/lib/db";
import { json } from "@/lib/http";
import { rowToBusiness } from "@/lib/business";

// 누구나: 예약 받는 업체 목록
export async function GET() {
  if (!process.env.DATABASE_URL) return json({ businesses: [] });
  const sql = await db();
  const rows = await sql`SELECT * FROM businesses WHERE active ORDER BY kind, name`;
  return json({ businesses: rows.map((r) => rowToBusiness(r)) });
}
