import type { NextRequest } from "next/server";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { json } from "@/lib/http";
import { isUuid, needUser } from "@/lib/pet-access";
import { rolesOf } from "@/lib/roles";
import { checkBody, shapeComments } from "@/lib/comments";
import { notifyAdmins, notifyUsers } from "@/lib/notify";
import { later } from "@/lib/wish";

// 누구나: 상품 댓글 보기(비밀글 내용은 쓴 사람·운영자에게만)
export async function GET(req: NextRequest) {
  const product = new URL(req.url).searchParams.get("product") ?? "";
  if (!process.env.DATABASE_URL) return json({ comments: [] });
  const me = await currentUser();
  const { admin } = await rolesOf(me);
  const sql = await db();
  const rows = await sql`WITH top AS (SELECT id FROM comments WHERE product_id = ${product} AND parent_id IS NULL ORDER BY created_at DESC LIMIT 200)
    SELECT c.*, u.name, EXISTS (SELECT 1 FROM admins a WHERE lower(a.email) = lower(u.email)) AS is_admin
    FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id IN (SELECT id FROM top) OR c.parent_id IN (SELECT id FROM top) ORDER BY c.created_at DESC`;
  return json({ comments: shapeComments(rows, me?.id ?? null, admin) });
}

// 댓글·답글 쓰기
export async function POST(req: NextRequest) {
  const r = await needUser(); if ("error" in r) return r.error;
  const b = await req.json().catch(() => ({}));
  const v = checkBody(b.body);
  if ("message" in v) return json({ error: "invalid", message: v.message }, 400);
  const { admin } = await rolesOf(r.me);
  const recent = await r.sql`SELECT count(*)::int AS n FROM comments WHERE user_id = ${r.me.id} AND created_at > now() - interval '1 minute'`;
  if (!admin && recent[0].n >= 5) return json({ error: "too_many", message: "댓글을 너무 빨리 쓰고 있어요. 잠시 뒤 다시 적어 주세요." }, 429);

  if (b.parentId) {
    const pid = String(b.parentId);
    const p = isUuid(pid) ? (await r.sql`SELECT c.*, p.name AS product_name FROM comments c LEFT JOIN products p ON p.id = c.product_id WHERE c.id = ${pid} AND c.parent_id IS NULL AND NOT c.deleted`)[0] : null;
    // 볼 수 없는 비밀글은 있는지도 알리지 않는다
    if (!p || (p.secret && !admin && String(p.user_id) !== r.me.id)) return json({ error: "not_found", message: "지워졌거나 볼 수 없는 댓글이에요." }, 404);
    const row = (await r.sql`INSERT INTO comments (product_id, user_id, parent_id, body, secret) VALUES (${p.product_id}, ${r.me.id}, ${pid}, ${v.body}, ${p.secret}) RETURNING id`)[0];
    const name = String(p.product_name ?? "상품");
    await later(async () => {
      // 메일·휴대폰 알림에는 비밀글 내용을 담지 않는다
      const text = p.secret ? `${name} · 비밀글에 답글이 달렸어요` : `${name} · ${v.body.slice(0, 60)}`;
      if (String(p.user_id) !== r.me.id) await notifyUsers([String(p.user_id)], { title: admin ? "판매자가 답글을 달았어요" : "내 댓글에 답글이 달렸어요", body: text, link: `/shop/p/${p.product_id}#comments` });
      if (!admin) await notifyAdmins({ title: "댓글에 새 답글이 있어요", body: text, link: "/admin?tab=comments" });
    });
    return json({ id: String(row.id) }, 201);
  }

  const product = (await r.sql`SELECT id, name FROM products WHERE id = ${String(b.productId ?? "")} AND active`)[0];
  if (!product) return json({ error: "not_found", message: "지금은 판매하지 않는 상품이에요." }, 404);
  const secret = b.secret === true;
  const row = (await r.sql`INSERT INTO comments (product_id, user_id, body, secret) VALUES (${product.id}, ${r.me.id}, ${v.body}, ${secret}) RETURNING id`)[0];
  if (!admin) await later(() => notifyAdmins({ title: secret ? "새 비밀 댓글이 달렸어요" : "새 댓글이 달렸어요", body: secret ? String(product.name) : `${product.name} · ${v.body.slice(0, 60)}`, link: "/admin?tab=comments" }));
  return json({ id: String(row.id) }, 201);
}
