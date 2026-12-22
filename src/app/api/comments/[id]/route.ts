import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid, needUser } from "@/lib/pet-access";
import { rolesOf } from "@/lib/roles";
import { checkBody } from "@/lib/comments";

type Ctx = { params: Promise<{ id: string }> };
const gone = () => json({ error: "not_found", message: "지워졌거나 볼 수 없는 댓글이에요." }, 404);

// 고치기: 쓴 사람만
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const r = await needUser(); if ("error" in r) return r.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return gone();
  const c = (await r.sql`SELECT * FROM comments WHERE id = ${id} AND user_id = ${r.me.id} AND NOT deleted`)[0];
  if (!c) return gone();
  const b = await req.json().catch(() => ({}));
  const v = checkBody(b.body);
  if ("message" in v) return json({ error: "invalid", message: v.message }, 400);
  const secret = c.parent_id ? !!c.secret : typeof b.secret === "boolean" ? b.secret : !!c.secret;
  if (c.secret && !secret) {
    // 비밀이라고 믿고 단 답글이 공개되지 않게 막는다
    const other = await r.sql`SELECT 1 FROM comments WHERE parent_id = ${id} AND user_id <> ${r.me.id} LIMIT 1`;
    if (other[0]) return json({ error: "invalid", message: "답글이 달린 비밀글은 공개로 바꿀 수 없어요." }, 400);
  }
  await r.sql`UPDATE comments SET body = ${v.body}, secret = ${secret}, edited_at = now() WHERE id = ${id}`;
  if (!c.parent_id) await r.sql`UPDATE comments SET secret = ${secret} WHERE parent_id = ${id}`;
  return json({ ok: true });
}

// 지우기: 쓴 사람 또는 운영자. 답글이 있으면 자리만 남긴다
export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const r = await needUser(); if ("error" in r) return r.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return gone();
  const { admin } = await rolesOf(r.me);
  const c = (await r.sql`SELECT * FROM comments WHERE id = ${id} AND NOT deleted AND (user_id = ${r.me.id} OR ${admin})`)[0];
  if (!c) return gone();
  const kids = await r.sql`SELECT 1 FROM comments WHERE parent_id = ${id} LIMIT 1`;
  if (kids[0]) await r.sql`UPDATE comments SET body = '', deleted = true WHERE id = ${id}`;
  else await r.sql`DELETE FROM comments WHERE id = ${id}`;
  if (c.parent_id) await r.sql`DELETE FROM comments p WHERE p.id = ${c.parent_id} AND p.deleted AND NOT EXISTS (SELECT 1 FROM comments k WHERE k.parent_id = p.id)`;
  return json({ ok: true });
}
