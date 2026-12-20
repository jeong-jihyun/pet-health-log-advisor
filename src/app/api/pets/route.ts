import type { NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { json } from "@/lib/http";
import { rowToPet, validatePet } from "@/lib/pet";

export async function GET() {
  const me = await currentUser();
  if (!me) return json({ error: "login" }, 401);
  const sql = await db();
  const rows = await sql`SELECT * FROM pets WHERE user_id = ${me.id} ORDER BY created_at`;
  return json({ pets: rows.map(rowToPet) });
}

export async function POST(req: NextRequest) {
  const me = await currentUser();
  if (!me) return json({ error: "login" }, 401);
  const v = validatePet(await req.json().catch(() => ({})));
  if (!v.ok) return json({ error: "invalid", errors: v.errors }, 400);
  const sql = await db();
  const count = await sql`SELECT count(*)::int AS n FROM pets WHERE user_id = ${me.id}`;
  if (count[0].n >= 20) return json({ error: "limit" }, 400);
  const p = v.value;
  const rows = await sql`INSERT INTO pets (user_id, name, species, breed, sex, neutered, birth, weight_kg, photo_url, memo, tone)
    VALUES (${me.id}, ${p.name}, ${p.species}, ${p.breed}, ${p.sex}, ${p.neutered}, ${p.birth}, ${p.weightKg}, ${p.photoUrl}, ${p.memo}, ${p.tone})
    RETURNING *`;
  return json({ pet: rowToPet(rows[0]) }, 201);
}
