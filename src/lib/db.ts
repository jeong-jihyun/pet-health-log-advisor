import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let _sql: NeonQueryFunction<false, false> | null = null;
let _ready: Promise<void> | null = null;

export function hasDb() {
  return Boolean(process.env.DATABASE_URL);
}

function client() {
  if (!process.env.DATABASE_URL) throw new Error("no_database");
  if (!_sql) _sql = neon(process.env.DATABASE_URL);
  return _sql;
}

// 처음 호출 때 표가 없으면 만듭니다(여러 번 실행해도 안전).
async function ensureSchema() {
  const sql = client();
  await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`;
  await sql`CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text UNIQUE,
    name text,
    image text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS accounts (
    provider text NOT NULL,
    provider_id text NOT NULL,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (provider, provider_id)
  )`;
  await sql`CREATE TABLE IF NOT EXISTS sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS email_codes (
    email text PRIMARY KEY,
    code_hash text NOT NULL,
    expires_at timestamptz NOT NULL,
    attempts int NOT NULL DEFAULT 0,
    sent_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS pets (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    species text NOT NULL,
    breed text NOT NULL DEFAULT '',
    sex text NOT NULL DEFAULT 'unknown',
    neutered boolean NOT NULL DEFAULT false,
    birth text,
    weight_kg numeric(6,2),
    photo_url text,
    memo text NOT NULL DEFAULT '',
    tone text NOT NULL DEFAULT 'sage',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS pets_user_idx ON pets(user_id)`;
  // 3단계: 건강 기록(보호자가 적은 관찰 기록만 저장, 진단 없음)
  await sql`CREATE TABLE IF NOT EXISTS health_entries (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date date NOT NULL,
    weight_kg numeric(6,2),
    condition text,
    symptoms text[] NOT NULL DEFAULT '{}',
    vaccine text NOT NULL DEFAULT '',
    next_vaccine date,
    note text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS health_pet_date_idx ON health_entries(pet_id, date)`;
  // 4단계: 일정(병원·그루밍·접종 — 실제 업체로 보내지 않는 모의 신청), 루틴
  await sql`CREATE TABLE IF NOT EXISTS schedules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
    kind text NOT NULL,
    place text NOT NULL DEFAULT '',
    date date NOT NULL,
    time text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'planned',
    note text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS schedules_user_date_idx ON schedules(user_id, date)`;
  await sql`CREATE TABLE IF NOT EXISTS routines (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
    kind text NOT NULL,
    title text NOT NULL,
    repeat text NOT NULL DEFAULT 'daily',
    time text NOT NULL DEFAULT '',
    done_on date,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  // 앨범
  await sql`CREATE TABLE IF NOT EXISTS pet_photos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pet_id uuid NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
    url text NOT NULL,
    caption text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  // 5단계: 장바구니(모의, 결제 없음)
  await sql`CREATE TABLE IF NOT EXISTS cart_items (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id text NOT NULL,
    qty int NOT NULL DEFAULT 1,
    PRIMARY KEY (user_id, product_id)
  )`;
  // 시험 데이터 표시(내 정보 > 시험 데이터에서 넣고 지움). 반려동물을 지우면 기록·일정·루틴·사진도 함께 지워진다.
  await sql`ALTER TABLE pets ADD COLUMN IF NOT EXISTS sample boolean NOT NULL DEFAULT false`;
  await sql`ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS sample boolean NOT NULL DEFAULT false`;

  // 7단계: 운영자(여러 명) · 상품
  await sql`CREATE TABLE IF NOT EXISTS admins (
    email text PRIMARY KEY,
    added_by text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`INSERT INTO admins (email, added_by) SELECT 'mujuk73@gmail.com', 'seed' WHERE NOT EXISTS (SELECT 1 FROM admins)`;
  await sql`CREATE TABLE IF NOT EXISTS products (
    id text PRIMARY KEY,
    name text NOT NULL,
    descr text NOT NULL DEFAULT '',
    detail text NOT NULL DEFAULT '',
    spec text NOT NULL DEFAULT '',
    price int NOT NULL,
    cat text NOT NULL,
    for_who text[] NOT NULL DEFAULT '{all}',
    art text NOT NULL DEFAULT 'bag',
    tone text NOT NULL DEFAULT 'sage',
    image_url text,
    stock int NOT NULL DEFAULT 100,
    active boolean NOT NULL DEFAULT true,
    pick boolean NOT NULL DEFAULT false,
    is_new boolean NOT NULL DEFAULT false,
    sort int NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS list_price int`;
  const pc = await sql`SELECT count(*)::int AS n FROM products`;
  if (!pc[0].n) {
    const { products } = await import("./products");
    let i = 0;
    for (const p of products) {
      await sql`INSERT INTO products (id, name, descr, detail, spec, price, cat, for_who, art, tone, pick, is_new, sort)
        VALUES (${p.id}, ${p.name}, ${p.desc}, ${p.detail}, ${p.spec}, ${p.price}, ${p.cat}, ${p.for}, ${p.art}, ${p.tone}, ${!!p.pick}, ${!!p.isNew}, ${i++})
        ON CONFLICT (id) DO NOTHING`;
    }
  }

  // 2차 진열 상품은 한 번만 넣는다(운영자가 지운 상품이 되살아나지 않게)
  await sql`CREATE TABLE IF NOT EXISTS seed_flags (name text PRIMARY KEY, done_at timestamptz NOT NULL DEFAULT now())`;
  if (!(await sql`SELECT 1 FROM seed_flags WHERE name = 'products_2'`).length) {
    const { products, SEED_LIST_PRICE } = await import("./products");
    let i = 0;
    for (const p of products) {
      const sort = i++;
      if (Number(p.id.slice(1)) >= 41) await sql`INSERT INTO products (id, name, descr, detail, spec, price, cat, for_who, art, tone, pick, is_new, sort)
        VALUES (${p.id}, ${p.name}, ${p.desc}, ${p.detail}, ${p.spec}, ${p.price}, ${p.cat}, ${p.for}, ${p.art}, ${p.tone}, ${!!p.pick}, ${!!p.isNew}, ${sort})
        ON CONFLICT (id) DO NOTHING`;
    }
    for (const [id, lp] of Object.entries(SEED_LIST_PRICE)) await sql`UPDATE products SET list_price = ${lp} WHERE id = ${id} AND list_price IS NULL AND price < ${lp}`;
    await sql`INSERT INTO seed_flags (name) VALUES ('products_2') ON CONFLICT DO NOTHING`;
  }

  // 준비된 상품 사진은 상품마다 한 번만 넣는다(운영자가 바꾸거나 뺀 사진은 건드리지 않음)
  const { PHOTO_IDS, photoOf } = await import("./products");
  const flags = new Set((await sql`SELECT name FROM seed_flags WHERE name LIKE 'photo_%'`).map((r) => String(r.name)));
  for (const id of PHOTO_IDS) {
    if (flags.has(`photo_${id}`)) continue;
    // 사진이 없어 보류했던 상품이면 사진과 함께 다시 판매
    await sql`UPDATE products SET image_url = ${photoOf(id)}, active = active OR EXISTS (SELECT 1 FROM seed_flags WHERE name = 'hold_' || ${id}::text)
      WHERE id = ${id} AND image_url IS NULL`;
    await sql`INSERT INTO seed_flags (name) VALUES (${`photo_${id}`}) ON CONFLICT DO NOTHING`;
  }

  // 사진 없는 상품은 판매 보류(한 번만). 어떤 상품을 보류했는지 hold_<id>로 남긴다
  if (!(await sql`SELECT 1 FROM seed_flags WHERE name = 'hold_no_photo'`).length) {
    await sql`WITH held AS (UPDATE products SET active = false WHERE image_url IS NULL AND active RETURNING id)
      INSERT INTO seed_flags (name) SELECT 'hold_' || id FROM held UNION ALL SELECT 'hold_no_photo' ON CONFLICT DO NOTHING`;
  }

  // 8단계: 주문(토스페이먼츠 시험 결제)
  await sql`CREATE TABLE IF NOT EXISTS orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    code text UNIQUE NOT NULL,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status text NOT NULL DEFAULT 'pending',
    items jsonb NOT NULL,
    subtotal int NOT NULL,
    shipping_fee int NOT NULL,
    total int NOT NULL,
    recipient text NOT NULL,
    phone text NOT NULL,
    address text NOT NULL,
    memo text NOT NULL DEFAULT '',
    payment_key text,
    payment_method text,
    paid_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS orders_user_idx ON orders(user_id, created_at DESC)`;

  // 9단계: 업체(운영자가 등록·초대) · 업체 예약
  await sql`CREATE TABLE IF NOT EXISTS businesses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    kind text NOT NULL,
    address text NOT NULL DEFAULT '',
    phone text NOT NULL DEFAULT '',
    hours text NOT NULL DEFAULT '',
    owner_email text NOT NULL,
    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`ALTER TABLE schedules ADD COLUMN IF NOT EXISTS business_id uuid REFERENCES businesses(id) ON DELETE SET NULL`;
  await sql`ALTER TABLE schedules ADD COLUMN IF NOT EXISTS reply text NOT NULL DEFAULT ''`;

  // 우편번호·상세 주소, 작은 동물 몸무게(1g 단위)
  await sql`ALTER TABLE businesses ADD COLUMN IF NOT EXISTS postcode text NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE businesses ADD COLUMN IF NOT EXISTS address_detail text NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS postcode text NOT NULL DEFAULT ''`;
  const old = await sql`SELECT table_name FROM information_schema.columns WHERE table_schema = current_schema() AND column_name = 'weight_kg' AND numeric_scale < 3`;
  if (old.some((r) => r.table_name === "pets")) await sql`ALTER TABLE pets ALTER COLUMN weight_kg TYPE numeric(8,3)`;
  if (old.some((r) => r.table_name === "health_entries")) await sql`ALTER TABLE health_entries ALTER COLUMN weight_kg TYPE numeric(8,3)`;

  // 10단계: 알림함 · 웹 푸시
  await sql`CREATE TABLE IF NOT EXISTS notifications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title text NOT NULL,
    body text NOT NULL DEFAULT '',
    link text NOT NULL DEFAULT '',
    dedupe text,
    read_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS notifications_dedupe_idx ON notifications(user_id, dedupe) WHERE dedupe IS NOT NULL`;
  await sql`CREATE TABLE IF NOT EXISTS push_subscriptions (
    endpoint text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    keys jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_mail boolean NOT NULL DEFAULT true`;
  // 찜: price는 찜한 때(또는 마지막 인하 알림 때)의 가격
  await sql`CREATE TABLE IF NOT EXISTS wishlist (
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id text NOT NULL,
    price int NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, product_id)
  )`;
  await sql`CREATE INDEX IF NOT EXISTS wishlist_product_idx ON wishlist(product_id)`;
  // 상품 댓글(공개·비밀, 답글 한 단계)
  await sql`CREATE TABLE IF NOT EXISTS comments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id text NOT NULL,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id uuid REFERENCES comments(id) ON DELETE CASCADE,
    body text NOT NULL,
    secret boolean NOT NULL DEFAULT false,
    deleted boolean NOT NULL DEFAULT false,
    edited_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS comments_product_idx ON comments(product_id, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS comments_parent_idx ON comments(parent_id)`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_wish boolean NOT NULL DEFAULT true`;
}

// 배포 직후 여러 요청이 같은 표를 동시에 만들면 하나가 실패한다(이미 있음·동시 수정). 그때만 잠깐 쉬고 다시 한다
const RACE = new Set(["23505", "42P07", "42701", "42710", "40P01", "XX000"]);
async function prepare() {
  for (let i = 0; ; i++) {
    try { return await ensureSchema(); } catch (e) {
      if (i >= 4 || !RACE.has(String((e as { code?: string }).code))) throw e;
      await new Promise((ok) => setTimeout(ok, 150 * (i + 1) + Math.random() * 200));
    }
  }
}

export async function db() {
  const sql = client();
  if (!_ready) _ready = prepare().catch((e) => { _ready = null; throw e; });
  await _ready;
  return sql;
}
