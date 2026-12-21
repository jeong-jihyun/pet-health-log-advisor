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
}

export async function db() {
  const sql = client();
  if (!_ready) _ready = ensureSchema().catch((e) => { _ready = null; throw e; });
  await _ready;
  return sql;
}
