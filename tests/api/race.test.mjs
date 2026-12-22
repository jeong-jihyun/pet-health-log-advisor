import { it, expect, vi } from "vitest";
process.env.DATABASE_URL = "postgres://local";
it("동시에 12곳에서 처음 열어도 모두 성공한다", async () => {
  const mods = [];
  for (let i = 0; i < 12; i++) { vi.resetModules(); mods.push(await import("@/lib/db")); }
  const r = await Promise.allSettled(mods.map((m) => m.db()));
  expect(r.filter((x) => x.status === "rejected").map((x) => String(x.reason))).toEqual([]);
  const sql = await mods[0].db();
  expect((await sql`SELECT count(*)::int n FROM products`)[0].n).toBe(80);
}, 60000);
