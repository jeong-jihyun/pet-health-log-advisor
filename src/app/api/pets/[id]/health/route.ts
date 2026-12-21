import type { NextRequest } from "next/server";
import { ownPet } from "@/lib/pet-access";
import { json } from "@/lib/http";
import { rowToEntry, validateHealth } from "@/lib/health";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const r = await ownPet(ctx);
  if ("error" in r) return r.error;
  const rows = await r.sql`SELECT * FROM health_entries WHERE pet_id = ${r.petId} ORDER BY date ASC, created_at ASC LIMIT 1000`;
  return json({ entries: rows.map(rowToEntry) });
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const r = await ownPet(ctx);
  if ("error" in r) return r.error;
  const v = validateHealth(await req.json().catch(() => ({})));
  if (!v.ok) return json({ error: "invalid", errors: v.errors }, 400);
  const e = v.value;
  const rows = await r.sql`INSERT INTO health_entries (pet_id, user_id, date, weight_kg, condition, symptoms, vaccine, next_vaccine, note)
    VALUES (${r.petId}, ${r.me.id}, ${e.date}, ${e.weightKg}, ${e.condition}, ${e.symptoms}, ${e.vaccine}, ${e.nextVaccine}, ${e.note}) RETURNING *`;
  // 가장 최근 날짜의 몸무게를 프로필 몸무게로 맞춘다
  if (e.weightKg != null) {
    await r.sql`UPDATE pets SET weight_kg = (SELECT weight_kg FROM health_entries WHERE pet_id = ${r.petId} AND weight_kg IS NOT NULL ORDER BY date DESC, created_at DESC LIMIT 1), updated_at = now() WHERE id = ${r.petId}`;
  }
  return json({ entry: rowToEntry(rows[0]) }, 201);
}
