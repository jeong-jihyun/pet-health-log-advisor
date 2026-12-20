import type { NextRequest } from "next/server";
import { del } from "@vercel/blob";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { json } from "@/lib/http";
import { rowToPet, validatePet } from "@/lib/pet";

type Ctx = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f-]{36}$/i;

async function load(ctx: Ctx) {
  const me = await currentUser();
  if (!me) return { error: json({ error: "login" }, 401) };
  const { id } = await ctx.params;
  if (!UUID.test(id)) return { error: json({ error: "not_found" }, 404) };
  const sql = await db();
  const rows = await sql`SELECT * FROM pets WHERE id = ${id} AND user_id = ${me.id}`;
  if (!rows[0]) return { error: json({ error: "not_found" }, 404) };
  return { me, sql, row: rows[0] };
}

async function dropBlob(url: unknown) {
  if (typeof url === "string" && url.includes(".blob.vercel-storage.com/") && process.env.BLOB_READ_WRITE_TOKEN) {
    await del(url).catch(() => {});
  }
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const r = await load(ctx);
  if ("error" in r) return r.error;
  return json({ pet: rowToPet(r.row) });
}

export async function PUT(req: NextRequest, ctx: Ctx) {
  const r = await load(ctx);
  if ("error" in r) return r.error;
  const v = validatePet(await req.json().catch(() => ({})));
  if (!v.ok) return json({ error: "invalid", errors: v.errors }, 400);
  const p = v.value;
  const rows = await r.sql`UPDATE pets SET name = ${p.name}, species = ${p.species}, breed = ${p.breed}, sex = ${p.sex}, neutered = ${p.neutered},
    birth = ${p.birth}, weight_kg = ${p.weightKg}, photo_url = ${p.photoUrl}, memo = ${p.memo}, tone = ${p.tone}, updated_at = now()
    WHERE id = ${r.row.id} RETURNING *`;
  if (r.row.photo_url && r.row.photo_url !== p.photoUrl) await dropBlob(r.row.photo_url);
  return json({ pet: rowToPet(rows[0]) });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const r = await load(ctx);
  if ("error" in r) return r.error;
  await r.sql`DELETE FROM pets WHERE id = ${r.row.id}`;
  await dropBlob(r.row.photo_url);
  return json({ ok: true });
}
