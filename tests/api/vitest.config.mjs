// 저장 기능 API 시험: 로컬 PostgreSQL로 Neon을 대신하고 로그인만 흉내 낸다.
// 실행: tests/api/README.md
import { defineConfig } from "vitest/config";
import path from "node:path";
const here = path.dirname(new URL(import.meta.url).pathname);
const repo = path.resolve(here, "../..");
export default defineConfig({
  resolve: { alias: { "@neondatabase/serverless": here + "/neon-stub.mjs", "@vercel/blob": here + "/blob-stub.mjs", "@": repo + "/src" } },
  test: { environment: "node", testTimeout: 20000, include: [here + "/*.test.mjs"] },
});
