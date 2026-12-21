import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid, needUser } from "@/lib/pet-access";
import { rowToRoutine } from "@/lib/care";

type Ctx = { params: Promise<{ id: string }> };
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// 오늘 했음 표시(doneOn = 보호자 기기 날짜) 또는 해제(null)
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const r = await needUser();
  if ("error" in r) return r.error;
  const { id } = await ctx.params;
  const { doneOn } = await req.json().catch(() => ({}));
  if (!isUuid(id) || !(doneOn === null || DATE.test(String(doneOn)))) return json({ error: "invalid" }, 400);
  const rows = await r.sql`UPDATE routines SET done_on = ${doneOn} WHERE id = ${id} AND user_id = ${r.me.id} RETURNING *`;
  return rows[0] ? json({ routine: rowToRoutine(rows[0]) }) : json({ error: "not_found" }, 404);
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const r = await needUser();
  if ("error" in r) return r.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "not_found" }, 404);
  const rows = await r.sql`DELETE FROM routines WHERE id = ${id} AND user_id = ${r.me.id} RETURNING id`;
  return rows[0] ? json({ ok: true }) : json({ error: "not_found" }, 404);
}
