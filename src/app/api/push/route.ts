import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";

// 웹 푸시 공개 키 / 구독 저장 / 구독 해제
export async function GET() {
  return json({ key: process.env.VAPID_PUBLIC_KEY ?? null });
}
export async function POST(req: NextRequest) {
  const r = await needUser(); if ("error" in r) return r.error;
  const sub = await req.json().catch(() => ({}));
  if (typeof sub?.endpoint !== "string" || !sub.endpoint.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) return json({ error: "invalid" }, 400);
  await r.sql`INSERT INTO push_subscriptions (endpoint, user_id, keys) VALUES (${sub.endpoint}, ${r.me.id}, ${JSON.stringify(sub.keys)}::jsonb)
    ON CONFLICT (endpoint) DO UPDATE SET user_id = ${r.me.id}, keys = ${JSON.stringify(sub.keys)}::jsonb`;
  return json({ ok: true });
}
export async function DELETE(req: NextRequest) {
  const r = await needUser(); if ("error" in r) return r.error;
  const { endpoint } = await req.json().catch(() => ({}));
  await r.sql`DELETE FROM push_subscriptions WHERE endpoint = ${String(endpoint)} AND user_id = ${r.me.id}`;
  return json({ ok: true });
}
