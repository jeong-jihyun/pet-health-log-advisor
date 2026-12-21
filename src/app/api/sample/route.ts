import type { NextRequest } from "next/server";
import { json } from "@/lib/http";
import { needUser } from "@/lib/pet-access";
import { addDays, buildSample, SAMPLE_CART } from "@/lib/sample";

// 시험 데이터: 로그인한 내 계정에만 넣고, pets.sample=true 표시로 한 번에 지운다.
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const seoulToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());

export async function GET() {
  const r = await needUser();
  if ("error" in r) return r.error;
  const rows = await r.sql`SELECT count(*)::int AS n FROM pets WHERE user_id = ${r.me.id} AND sample`;
  return json({ pets: rows[0].n });
}

export async function POST(req: NextRequest) {
  const r = await needUser();
  if ("error" in r) return r.error;
  const { sql, me } = r;
  const body = await req.json().catch(() => ({}));
  const today = DAY.test(String(body.today ?? "")) ? String(body.today) : seoulToday();
  const has = await sql`SELECT count(*)::int AS n, count(*) FILTER (WHERE sample)::int AS s FROM pets WHERE user_id = ${me.id}`;
  if (has[0].s > 0) return json({ error: "exists" }, 409);
  const data = buildSample(today);
  if (has[0].n + data.length > 20) return json({ error: "limit" }, 400);

  const petRows = data.map((d) => ({ key: d.key, ...d.pet }));
  const inserted = await sql`INSERT INTO pets (user_id, name, species, breed, sex, neutered, birth, weight_kg, photo_url, memo, tone, sample)
    SELECT ${me.id}, x.name, x.species, x.breed, x.sex, x."neutered", x.birth, x."weightKg", x."photoUrl", x.memo, x.tone, true
    FROM jsonb_to_recordset(${JSON.stringify(petRows)}::jsonb) AS x(name text, species text, breed text, sex text, "neutered" boolean, birth text, "weightKg" numeric, "photoUrl" text, memo text, tone text)
    RETURNING id, name`;
  const idOf = Object.fromEntries(data.map((d) => [d.key, String(inserted.find((x) => x.name === d.pet.name)?.id)]));

  const health = data.flatMap((d) => d.health.map((h) => ({ pet: idOf[d.key], ...h, symptoms: h.symptoms.join("|") })));
  const schedules = data.flatMap((d) => d.schedules.map((s) => ({ pet: idOf[d.key], ...s })));
  const routines = data.flatMap((d) => d.routines.map((s) => ({ pet: idOf[d.key], ...s, doneOn: s.repeat === "daily" && s.time && s.time < "10:00" ? today : null })));
  const photos = data.flatMap((d) => d.photos.map((p) => ({ pet: idOf[d.key], url: p.url, caption: p.caption, at: addDays(today, -p.daysAgo) })));

  await sql`INSERT INTO health_entries (pet_id, user_id, date, weight_kg, condition, symptoms, vaccine, next_vaccine, note)
    SELECT x.pet::uuid, ${me.id}, x.date::date, x."weightKg", x.condition, coalesce(string_to_array(nullif(x.symptoms, ''), '|'), '{}'), x.vaccine, x."nextVaccine"::date, x.note
    FROM jsonb_to_recordset(${JSON.stringify(health)}::jsonb) AS x(pet text, date text, "weightKg" numeric, condition text, symptoms text, vaccine text, "nextVaccine" text, note text)`;
  await sql`INSERT INTO schedules (user_id, pet_id, kind, place, date, time, status, note)
    SELECT ${me.id}, x.pet::uuid, x.kind, x.place, x.date::date, x.time, x.status, x.note
    FROM jsonb_to_recordset(${JSON.stringify(schedules)}::jsonb) AS x(pet text, kind text, place text, date text, time text, status text, note text)`;
  await sql`INSERT INTO routines (user_id, pet_id, kind, title, repeat, time, done_on)
    SELECT ${me.id}, x.pet::uuid, x.kind, x.title, x.repeat, x.time, x."doneOn"::date
    FROM jsonb_to_recordset(${JSON.stringify(routines)}::jsonb) AS x(pet text, kind text, title text, repeat text, time text, "doneOn" text)`;
  await sql`INSERT INTO pet_photos (user_id, pet_id, url, caption, created_at)
    SELECT ${me.id}, x.pet::uuid, x.url, x.caption, x.at::timestamptz
    FROM jsonb_to_recordset(${JSON.stringify(photos)}::jsonb) AS x(pet text, url text, caption text, at text)`;
  await sql`INSERT INTO cart_items (user_id, product_id, qty, sample)
    SELECT ${me.id}, x."productId", x.qty, true FROM jsonb_to_recordset(${JSON.stringify(SAMPLE_CART)}::jsonb) AS x("productId" text, qty int)
    ON CONFLICT (user_id, product_id) DO NOTHING`;
  return json({ pets: data.length, health: health.length, schedules: schedules.length, routines: routines.length, photos: photos.length, cart: SAMPLE_CART.length }, 201);
}

// 시험 데이터만 지우기: 시험 반려동물(딸린 기록·일정·루틴·사진 함께)과 시험으로 담은 장바구니
export async function DELETE() {
  const r = await needUser();
  if ("error" in r) return r.error;
  const del = await r.sql`DELETE FROM pets WHERE user_id = ${r.me.id} AND sample RETURNING id`;
  await r.sql`DELETE FROM cart_items WHERE user_id = ${r.me.id} AND sample`;
  return json({ pets: del.length });
}
