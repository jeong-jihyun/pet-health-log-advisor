import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { ownPet } from "@/lib/pet-access";
import { rowToPhoto } from "@/lib/care";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const r = await ownPet(ctx);
  if ("error" in r) return r.error;
  const rows = await r.sql`SELECT * FROM pet_photos WHERE pet_id = ${r.petId} ORDER BY created_at DESC LIMIT 200`;
  return json({ photos: rows.map(rowToPhoto) });
}

// 사진 파일은 /api/upload로 먼저 올리고, 받은 주소를 여기에 저장
export async function POST(req: NextRequest, ctx: Ctx) {
  const r = await ownPet(ctx);
  if ("error" in r) return r.error;
  const { url, caption } = await req.json().catch(() => ({}));
  if (typeof url !== "string" || !url.includes(".blob.vercel-storage.com/")) return json({ error: "invalid" }, 400);
  const rows = await r.sql`INSERT INTO pet_photos (user_id, pet_id, url, caption)
    VALUES (${r.me.id}, ${r.petId}, ${url}, ${String(caption ?? "").trim().slice(0, 60)}) RETURNING *`;
  return json({ photo: rowToPhoto(rows[0]) }, 201);
}
