import { describe, it, expect, vi, beforeAll } from "vitest";

let ME = null;
vi.mock("@/lib/auth", () => ({ currentUser: async () => globalThis.__ME }));
process.env.DATABASE_URL = "postgres://local";

const req = (body) => new Request("http://t/x", { method: "POST", body: body === undefined ? undefined : JSON.stringify(body), headers: { "content-type": "application/json" } });
const ctx = (p) => ({ params: Promise.resolve(p) });
const j = async (res) => ({ status: res.status, body: await res.json() });

let petId, otherPet;
beforeAll(async () => {
  const { db } = await import("@/lib/db");
  const sql = await db(); // 표 만들기(ensureSchema)
  const u = await sql`INSERT INTO users (email, name) VALUES ('t@example.com','테스터') RETURNING id`;
  const u2 = await sql`INSERT INTO users (email, name) VALUES ('o@example.com','남') RETURNING id`;
  globalThis.__ME = ME = { id: u[0].id, email: "t@example.com", name: "테스터", image: null };
  const p = await sql`INSERT INTO pets (user_id, name, species) VALUES (${u[0].id}, '거북이', 'other') RETURNING id`;
  const p2 = await sql`INSERT INTO pets (user_id, name, species) VALUES (${u2[0].id}, '남의펫', 'dog') RETURNING id`;
  petId = p[0].id; otherPet = p2[0].id;
});

describe("건강 기록", () => {
  it("저장·목록·몸무게 반영·삭제", async () => {
    const H = await import("@/app/api/pets/[id]/health/route");
    let r = await j(await H.POST(req({ date: "2026-12-20", weightKg: "1.25", condition: "good", symptoms: ["구토", "구토", " "], note: "메모" }), ctx({ id: petId })));
    expect(r.status).toBe(201); expect(r.body.entry.symptoms).toEqual(["구토"]); expect(r.body.entry.date).toBe("2026-12-20");
    const id1 = r.body.entry.id;
    r = await j(await H.POST(req({ date: "2026-12-21", weightKg: 1.4 }), ctx({ id: petId })));
    expect(r.status).toBe(201);
    r = await j(await H.POST(req({ date: "2026-12-21" }), ctx({ id: petId })));
    expect(r.status).toBe(400); // 빈 기록 거절
    r = await j(await H.GET(req(), ctx({ id: petId })));
    expect(r.body.entries.map((e) => e.weightKg)).toEqual([1.25, 1.4]);
    const P = await import("@/app/api/pets/[id]/route");
    expect((await j(await P.GET(req(), ctx({ id: petId })))).body.pet.weightKg).toBe(1.4);
    const D = await import("@/app/api/pets/[id]/health/[entryId]/route");
    expect((await D.DELETE(req(), ctx({ id: petId, entryId: id1 }))).status).toBe(200);
    expect((await j(await H.GET(req(), ctx({ id: petId })))).body.entries.length).toBe(1);
    expect((await H.GET(req(), ctx({ id: otherPet }))).status).toBe(404); // 남의 반려동물 막힘
  });
});

describe("일정(모의 예약)", () => {
  it("신청·상태 변경·삭제", async () => {
    const S = await import("@/app/api/schedules/route");
    let r = await j(await S.POST(req({ petId, kind: "vet", place: "동물병원", date: "2026-12-28", time: "10:30", status: "requested" })));
    expect(r.status).toBe(201); expect(r.body.schedule.date).toBe("2026-12-28");
    const id = r.body.schedule.id;
    expect((await S.POST(req({ petId: otherPet, kind: "vet", date: "2026-12-28" }))).status).toBe(400);
    expect((await S.POST(req({ petId, kind: "bad", date: "x" }))).status).toBe(400);
    const X = await import("@/app/api/schedules/[id]/route");
    const patch = new Request("http://t", { method: "PATCH", body: JSON.stringify({ status: "done" }) });
    r = await j(await X.PATCH(patch, ctx({ id })));
    expect(r.body.schedule.status).toBe("done");
    r = await j(await S.GET());
    expect(r.body.schedules.length).toBe(1);
    expect((await X.DELETE(req(), ctx({ id }))).status).toBe(200);
    expect((await j(await S.GET())).body.schedules.length).toBe(0);
  });
});

describe("루틴", () => {
  it("추가·오늘 했음·해제·삭제", async () => {
    const R = await import("@/app/api/routines/route");
    let r = await j(await R.POST(req({ petId, kind: "walk", title: "", repeat: "daily", time: "08:00" })));
    expect(r.status).toBe(201); expect(r.body.routine.title).toBe("산책");
    const id = r.body.routine.id;
    const X = await import("@/app/api/routines/[id]/route");
    r = await j(await X.PATCH(new Request("http://t", { method: "PATCH", body: JSON.stringify({ doneOn: "2026-12-21" }) }), ctx({ id })));
    expect(r.body.routine.doneOn).toBe("2026-12-21");
    r = await j(await X.PATCH(new Request("http://t", { method: "PATCH", body: JSON.stringify({ doneOn: null }) }), ctx({ id })));
    expect(r.body.routine.doneOn).toBe(null);
    expect((await X.DELETE(req(), ctx({ id }))).status).toBe(200);
  });
});

describe("앨범", () => {
  it("사진 저장·목록·삭제", async () => {
    const A = await import("@/app/api/pets/[id]/photos/route");
    expect((await A.POST(req({ url: "https://evil.com/a.png" }), ctx({ id: petId }))).status).toBe(400);
    let r = await j(await A.POST(req({ url: "https://abc.public.blob.vercel-storage.com/pets/a.webp" }), ctx({ id: petId })));
    expect(r.status).toBe(201);
    const D = await import("@/app/api/pets/[id]/photos/[photoId]/route");
    expect((await j(await A.GET(req(), ctx({ id: petId })))).body.photos.length).toBe(1);
    expect((await D.DELETE(req(), ctx({ id: petId, photoId: r.body.photo.id }))).status).toBe(200);
  });
});

describe("장바구니(모의 주문)", () => {
  it("담기·수량·빼기·주문(비우기)", async () => {
    const C = await import("@/app/api/cart/route");
    const put = (b) => C.PUT(new Request("http://t", { method: "PUT", body: JSON.stringify(b) }));
    expect((await put({ productId: "p1", qty: 2 })).status).toBe(200);
    expect((await put({ productId: "p1", qty: 3 })).status).toBe(200);
    expect((await put({ productId: "p2", qty: 1 })).status).toBe(200);
    expect((await put({ productId: "nope", qty: 1 })).status).toBe(400);
    let r = await j(await C.GET());
    expect(r.body.items.find((i) => i.productId === "p1").qty).toBe(3);
    await put({ productId: "p2", qty: 0 });
    expect((await j(await C.GET())).body.items.length).toBe(1);
    await C.DELETE();
    expect((await j(await C.GET())).body.items.length).toBe(0);
  });
});

describe("로그인 안 됨", () => {
  it("모든 저장 기능이 401", async () => {
    const keep = globalThis.__ME; globalThis.__ME = null;
    const S = await import("@/app/api/schedules/route");
    const C = await import("@/app/api/cart/route");
    expect((await S.GET()).status).toBe(401);
    expect((await C.GET()).status).toBe(401);
    globalThis.__ME = keep;
  });
});
