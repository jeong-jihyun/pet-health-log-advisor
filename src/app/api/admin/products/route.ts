import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needAdmin } from "@/lib/roles";
import { rowToProduct, validateProduct } from "@/lib/shop";

export async function GET() {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const rows = await r.sql`SELECT * FROM products ORDER BY sort ASC, created_at ASC`;
  return json({ products: rows.map(rowToProduct) });
}

export async function POST(req: NextRequest) {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const v = validateProduct(await req.json().catch(() => ({})));
  if (!v.ok) return json({ error: "invalid", errors: v.errors }, 400);
  const p = v.value;
  const id = "p" + Date.now().toString(36);
  const rows = await r.sql`INSERT INTO products (id, name, descr, detail, spec, price, list_price, cat, for_who, art, tone, image_url, stock, active, pick, is_new, sort)
    VALUES (${id}, ${p.name}, ${p.desc}, ${p.detail}, ${p.spec}, ${p.price}, ${p.listPrice}, ${p.cat}, ${p.for}, ${p.art}, ${p.tone}, ${p.imageUrl}, ${p.stock}, ${p.active}, ${p.pick}, ${p.isNew},
      (SELECT COALESCE(min(sort), 0) - 1 FROM products)) RETURNING *`;
  return json({ product: rowToProduct(rows[0]) }, 201);
}
