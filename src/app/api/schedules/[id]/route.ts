import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid, needUser } from "@/lib/pet-access";
import { rowToSchedule } from "@/lib/care";

type Ctx = { params: Promise<{ id: string }> };
const STATUSES = ["requested", "planned", "done", "cancelled"];

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const r = await needUser();
  if ("error" in r) return r.error;
  const { id } = await ctx.params;
  const { status } = await req.json().catch(() => ({}));
  if (!isUuid(id) || !STATUSES.includes(status)) return json({ error: "invalid" }, 400);
  const rows = await r.sql`UPDATE schedules SET status = ${status} WHERE id = ${id} AND user_id = ${r.me.id} RETURNING *`;
  if (!rows[0]) return json({ error: "not_found" }, 404);
  return json({ schedule: rowToSchedule(rows[0]) });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const r = await needUser();
  if ("error" in r) return r.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "not_found" }, 404);
  const rows = await r.sql`DELETE FROM schedules WHERE id = ${id} AND user_id = ${r.me.id} RETURNING id`;
  return rows[0] ? json({ ok: true }) : json({ error: "not_found" }, 404);
}
