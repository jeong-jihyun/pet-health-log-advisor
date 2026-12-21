import pg from "pg";
pg.types.setTypeParser(1082, (v) => v);
const pool = new pg.Pool({ connectionString: process.env.TEST_PG_URL ?? "postgres://postgres:pw@localhost:5432/pawtest" });
export function neon() {
  return (strings, ...vals) => {
    let text = strings[0];
    vals.forEach((_, i) => { text += "$" + (i + 1) + strings[i + 1]; });
    return pool.query(text, vals).then((r) => r.rows);
  };
}
