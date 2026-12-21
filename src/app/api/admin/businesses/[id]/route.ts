import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { isUuid } from "@/lib/pet-access";
import { needAdmin } from "@/lib/roles";
import { rowToBusiness, validateBusiness } from "@/lib/business";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const r = await needAdmin(); if ("error" in r) return r.error;
  const { id } = await ctx.params;
  if (!isUuid(id)) return json({ error: "not_found" }, 404);
  const v = validateBusiness(await req.json().catch(() => ({})));
  if (Object.keys(v.errors).length) return json({ error: "invalid", errors: v.errors }, 400);
  const b = v.value;
  const rows = await r.sql`UPDATE businesses SET name = ${b.name}, kind = ${b.kind}, postcode = ${b.postcode}, address = ${b.address}, address_detail = ${b.addressDetail}, phone = ${b.phone}, hours = ${b.hours},
    owner_email = ${b.ownerEmail}, active = ${b.active} WHERE id = ${id} RETURNING *`;
  return rows[0] ? json({ business: rowToBusiness(rows[0], true) }) : json({ error: "not_found" }, 404);
}
