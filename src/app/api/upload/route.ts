import type { NextRequest } from "next/server";
import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";
import { currentUser } from "@/lib/auth";
import { json } from "@/lib/http";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// 사진은 화면에서 긴 변 1280px·webp/jpeg로 줄여 보내므로 3MB면 충분합니다.
export async function POST(req: NextRequest) {
  const me = await currentUser();
  if (!me) return json({ error: "login" }, 401);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return json({ error: "not_ready" }, 503);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "no_file" }, 400);
  const ext = TYPES[file.type];
  if (!ext) return json({ error: "type" }, 400);
  if (file.size > 3 * 1024 * 1024) return json({ error: "size" }, 400);
  const blob = await put(`pets/${me.id}/${randomUUID()}.${ext}`, file, { access: "public", contentType: file.type });
  return json({ url: blob.url });
}
