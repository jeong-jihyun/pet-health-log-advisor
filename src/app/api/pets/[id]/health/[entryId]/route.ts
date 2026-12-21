import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid, ownPet } from "@/lib/pet-access";

type Ctx = { params: Promise<{ id: string; entryId: string }> };

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const r = await ownPet(ctx);
  if ("error" in r) return r.error;
  const { entryId } = await ctx.params;
  if (!isUuid(entryId)) return json({ error: "not_found" }, 404);
  const rows = await r.sql`DELETE FROM health_entries WHERE id = ${entryId} AND pet_id = ${r.petId} RETURNING weight_kg`;
  if (!rows[0]) return json({ error: "not_found" }, 404);
  if (rows[0].weight_kg != null) {
    await r.sql`UPDATE pets SET weight_kg = COALESCE((SELECT weight_kg FROM health_entries WHERE pet_id = ${r.petId} AND weight_kg IS NOT NULL ORDER BY date DESC, created_at DESC LIMIT 1), weight_kg), updated_at = now() WHERE id = ${r.petId}`;
  }
  return json({ ok: true });
}
