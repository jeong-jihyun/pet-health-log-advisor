import { currentUser } from "./auth";
import { db } from "./db";
import { json } from "./http";

const UUID = /^[0-9a-f-]{36}$/i;
export const isUuid = (s: string) => UUID.test(s);

/** 로그인한 사용자의 반려동물인지 확인한다 */
export async function ownPet(ctx: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (!me) return { error: json({ error: "login" }, 401) };
  const { id } = await ctx.params;
  if (!isUuid(id)) return { error: json({ error: "not_found" }, 404) };
  const sql = await db();
  const rows = await sql`SELECT id FROM pets WHERE id = ${id} AND user_id = ${me.id}`;
  if (!rows[0]) return { error: json({ error: "not_found" }, 404) };
  return { me, sql, petId: id };
}

/** 로그인만 확인 */
export async function needUser() {
  const me = await currentUser();
  if (!me) return { error: json({ error: "login" }, 401) };
  return { me, sql: await db() };
}
