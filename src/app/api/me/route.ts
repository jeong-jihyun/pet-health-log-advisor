import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { json } from "@/lib/http";
import type { NextRequest } from "next/server";

export async function GET() {
  try {
    return json({ user: await currentUser() });
  } catch (e) {
    console.error("me", e);
    return json({ user: null, error: "server" }, 500);
  }
}

// 보호자 이름 바꾸기
export async function PATCH(req: NextRequest) {
  const me = await currentUser();
  if (!me) return json({ error: "login" }, 401);
  const { name } = await req.json().catch(() => ({}));
  const v = String(name ?? "").trim().slice(0, 30);
  if (!v) return json({ error: "invalid" }, 400);
  const sql = await db();
  await sql`UPDATE users SET name = ${v} WHERE id = ${me.id}`;
  return json({ ok: true });
}
