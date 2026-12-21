import type { NextRequest } from "next/server";
import { del } from "@vercel/blob";
import { json } from "@/lib/http";
import { isUuid, ownPet } from "@/lib/pet-access";

type Ctx = { params: Promise<{ id: string; photoId: string }> };

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const r = await ownPet(ctx);
  if ("error" in r) return r.error;
  const { photoId } = await ctx.params;
  if (!isUuid(photoId)) return json({ error: "not_found" }, 404);
  const rows = await r.sql`DELETE FROM pet_photos WHERE id = ${photoId} AND pet_id = ${r.petId} RETURNING url`;
  if (!rows[0]) return json({ error: "not_found" }, 404);
  if (process.env.BLOB_READ_WRITE_TOKEN) await del(String(rows[0].url)).catch(() => {});
  return json({ ok: true });
}
