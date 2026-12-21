import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid, needUser } from "@/lib/pet-access";
import { rowToRoutine, validateRoutine } from "@/lib/care";

export async function GET() {
  const r = await needUser();
  if ("error" in r) return r.error;
  const rows = await r.sql`SELECT * FROM routines WHERE user_id = ${r.me.id} ORDER BY time ASC, created_at ASC LIMIT 300`;
  return json({ routines: rows.map(rowToRoutine) });
}

export async function POST(req: NextRequest) {
  const r = await needUser();
  if ("error" in r) return r.error;
  const v = validateRoutine(await req.json().catch(() => ({})));
  if (!v.ok) return json({ error: "invalid", errors: v.errors }, 400);
  const x = v.value;
  if (!isUuid(x.petId)) return json({ error: "invalid" }, 400);
  const own = await r.sql`SELECT id FROM pets WHERE id = ${x.petId} AND user_id = ${r.me.id}`;
  if (!own[0]) return json({ error: "invalid" }, 400);
  const rows = await r.sql`INSERT INTO routines (user_id, pet_id, kind, title, repeat, time)
    VALUES (${r.me.id}, ${x.petId}, ${x.kind}, ${x.title}, ${x.repeat}, ${x.time}) RETURNING *`;
  return json({ routine: rowToRoutine(rows[0]) }, 201);
}
