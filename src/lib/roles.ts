// 역할: 운영자(admins 표의 메일), 업체 담당자(businesses.owner_email)
import { currentUser, type Me } from "./auth";
import { db } from "./db";
import { json } from "./http";

export async function rolesOf(me: Me | null) {
  if (!me?.email) return { admin: false, businessIds: [] as string[] };
  const sql = await db();
  const email = me.email.toLowerCase();
  const a = await sql`SELECT 1 FROM admins WHERE lower(email) = ${email}`;
  const b = await sql`SELECT id FROM businesses WHERE lower(owner_email) = ${email} AND active`;
  return { admin: !!a[0], businessIds: b.map((r) => String(r.id)) };
}

export async function needAdmin() {
  const me = await currentUser();
  if (!me) return { error: json({ error: "login" }, 401) };
  const r = await rolesOf(me);
  if (!r.admin) return { error: json({ error: "forbidden" }, 403) };
  return { me, sql: await db() };
}

export async function needBusiness() {
  const me = await currentUser();
  if (!me) return { error: json({ error: "login" }, 401) };
  const r = await rolesOf(me);
  if (!r.businessIds.length) return { error: json({ error: "forbidden" }, 403) };
  return { me, sql: await db(), businessIds: r.businessIds };
}
