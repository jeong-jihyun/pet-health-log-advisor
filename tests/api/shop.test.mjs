// 쇼핑·주문·결제(토스 응답은 흉내)·운영자·업체 예약·알림 API 시험
import { describe, it, expect, vi, beforeAll } from "vitest";

vi.mock("@/lib/auth", () => ({ currentUser: async () => globalThis.__ME2 }));
vi.mock("@/lib/mail", () => ({ mailReady: () => true, sendMail: async (to, subject) => { (globalThis.__MAILS ??= []).push({ to, subject }); }, sendCodeMail: async () => {} }));
process.env.DATABASE_URL = "postgres://local";

const tossCalls = [];
globalThis.fetch = async (url, init) => {
  tossCalls.push({ url: String(url), body: init?.body });
  const ok = !String(init?.body ?? "").includes("FAILME");
  return new Response(JSON.stringify(ok ? { status: "DONE", method: "카드", approvedAt: new Date().toISOString() } : { message: "테스트 실패" }), { status: ok ? 200 : 400 });
};

const req = (body, method = "POST") => new Request("http://t/x", { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { "content-type": "application/json" } });
const ctx = (p) => ({ params: Promise.resolve(p) });
const j = async (res) => ({ status: res.status, body: await res.json() });

let admin, buyer, owner, sql, petId;
const as = (u) => { globalThis.__ME2 = u; };
beforeAll(async () => {
  const { db } = await import("@/lib/db");
  sql = await db();
  const mk = async (email, name) => ({ id: (await sql`INSERT INTO users (email, name) VALUES (${email}, ${name}) ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name RETURNING id`)[0].id, email, name, image: null });
  admin = await mk("mujuk73@gmail.com", "운영자");
  buyer = await mk("buyer@example.com", "구매자");
  owner = await mk("vet@example.com", "병원장");
  petId = (await sql`INSERT INTO pets (user_id, name, species) VALUES (${buyer.id}, '보리', 'dog') RETURNING id`)[0].id;
});

describe("운영자 권한", () => {
  it("운영자가 아니면 운영자 API가 막힌다", async () => {
    as(buyer);
    const P = await import("@/app/api/admin/products/route");
    expect((await P.GET()).status).toBe(403);
    as(null);
    expect((await P.GET()).status).toBe(401);
  });
  it("운영자 추가·마지막 운영자는 못 뺀다", async () => {
    as(admin);
    const A = await import("@/app/api/admin/admins/route");
    expect((await j(await A.POST(req({ email: "Sub@Example.com" })))).status).toBe(201);
    let r = await j(await A.GET());
    expect(r.body.admins.map((a) => a.email).sort()).toEqual(["mujuk73@gmail.com", "sub@example.com"]);
    expect((await A.DELETE(new Request("http://t/x?email=sub%40example.com", { method: "DELETE" }))).status).toBe(200);
    expect((await A.DELETE(new Request("http://t/x?email=mujuk73%40gmail.com", { method: "DELETE" }))).status).toBe(400);
  });
});

let prodId;
describe("상품 관리", () => {
  it("등록·수정·공개 목록 반영", async () => {
    as(admin);
    const P = await import("@/app/api/admin/products/route");
    let r = await j(await P.POST(req({ name: "시험 사료", desc: "한 줄", detail: "", spec: "1kg", price: 12000, stock: 2, cat: "food", for: ["dog"], art: "bag", tone: "sage", active: true, imageUrl: "https://t.public.blob.vercel-storage.com/a.webp" })));
    expect(r.status).toBe(201); prodId = r.body.product.id;
    expect((await P.POST(req({ name: "", price: -1 }))).status).toBe(400);
    const X = await import("@/app/api/admin/products/[id]/route");
    r = await j(await X.PATCH(req({ price: 20000 }, "PATCH"), ctx({ id: prodId })));
    expect(r.body.product.price).toBe(20000);
    const Pub = await import("@/app/api/products/route");
    r = await j(await Pub.GET());
    expect(r.body.products.some((p) => p.id === prodId && p.price === 20000)).toBe(true);
    expect(r.body.products.length).toBe(30); // 사진 있는 기본 상품 29 + 시험 상품 1
    expect(r.body.products.find((p) => p.id === "p1").listPrice).toBe(34000);
    expect(r.body.products.find((p) => p.id === "p1").imageUrl).toBe("/products/p1.webp");
    expect((await X.PATCH(req({ listPrice: 10000 }, "PATCH"), ctx({ id: prodId }))).status).toBe(400); // 판매가보다 낮은 할인 전 가격
    expect((await j(await X.PATCH(req({ listPrice: 25000 }, "PATCH"), ctx({ id: prodId })))).body.product.listPrice).toBe(25000);
    expect((await j(await X.PATCH(req({ listPrice: null }, "PATCH"), ctx({ id: prodId })))).body.product.listPrice).toBe(null); // 기본 상품도 들어 있음
  });
  it("사진 없는 상품은 보류되고, 담아 둔 장바구니에서도 빠진다", async () => {
    as(admin);
    const X = await import("@/app/api/admin/products/[id]/route");
    const Cart = await import("@/app/api/cart/route");
    expect((await sql`SELECT count(*)::int AS n FROM products WHERE NOT active AND image_url IS NULL`)[0].n).toBe(51);
    expect((await sql`SELECT count(*)::int AS n FROM seed_flags WHERE name LIKE 'hold_p%'`)[0].n).toBe(51);
    // 사진 없이 판매를 켜도 보류로 남는다
    expect((await j(await X.PATCH(req({ active: true }, "PATCH"), ctx({ id: "p5" })))).body.product.active).toBe(false);
    as(buyer);
    expect((await Cart.PUT(req({ productId: "p29", qty: 1 }, "PUT"))).status).toBe(400);
    await sql`INSERT INTO cart_items (user_id, product_id, qty) VALUES (${buyer.id}, 'p29', 1)`;
    expect((await j(await Cart.GET())).body.items).toEqual([]);
  });
});

let order;
describe("주문·결제", () => {
  it("재고보다 많이 담으면 거절, 주문은 서버 가격·배송비로 계산", async () => {
    as(buyer);
    const C = await import("@/app/api/cart/route");
    expect((await C.PUT(req({ productId: prodId, qty: 3 }, "PUT"))).status).toBe(400);
    expect((await C.PUT(req({ productId: prodId, qty: 1 }, "PUT"))).status).toBe(200);
    const O = await import("@/app/api/orders/route");
    expect((await O.POST(req({ recipient: "", phone: "", address: "" }))).status).toBe(400);
    const r = await j(await O.POST(req({ recipient: "구매자", phone: "01012345678", postcode: "13561", address: "경기 성남시 분당구 정자일로 1", addressDetail: "101호", memo: "" })));
    expect(r.status).toBe(201);
    order = r.body.order;
    expect(order.subtotal).toBe(20000); expect(order.shippingFee).toBe(3000); expect(order.total).toBe(23000);
    expect(order.status).toBe("pending");
    expect(order.phone).toBe("010-1234-5678"); expect(order.postcode).toBe("13561"); expect(order.address).toContain("101호");
    expect((await O.POST(req({ recipient: "구매자", phone: "010-12", postcode: "13561", address: "경기 성남시 분당구" }))).status).toBe(400);
    expect((await O.POST(req({ recipient: "구매자", phone: "01012345678", address: "경기 성남시 분당구" }))).status).toBe(400); // 우편번호 없음
    const W = await import("@/app/api/orders/pending/route");
    const get = (c) => W.GET(new Request(`http://t/x?code=${c}`));
    const pend = await j(await get(order.code));
    expect(pend.body.order.total).toBe(23000); expect(pend.body.order.items[0].spec).toBe("1kg");
    as(admin); expect((await get(order.code)).status).toBe(404); as(buyer); // 남의 주문은 못 봄
    expect(order.code).toMatch(/^[A-Za-z0-9_=-]{6,64}$/);
    expect((await j(await O.GET())).body.orders.length).toBe(0); // 결제 전 주문은 목록에 안 보임
  });
  it("금액이 다르면 승인 거절, 맞으면 결제 완료·재고 감소·장바구니 비움·알림", async () => {
    as(buyer);
    const F = await import("@/app/api/orders/confirm/route");
    expect((await F.POST(req({ paymentKey: "pk_1", orderId: order.code, amount: 100 }))).status).toBe(400);
    const r = await j(await F.POST(req({ paymentKey: "pk_1", orderId: order.code, amount: 23000 })));
    expect(r.status).toBe(200); expect(r.body.order.status).toBe("paid");
    expect(tossCalls.some((c) => c.url.includes("/v1/payments/confirm"))).toBe(true);
    expect((await sql`SELECT stock FROM products WHERE id = ${prodId}`)[0].stock).toBe(1);
    expect((await sql`SELECT count(*)::int n FROM cart_items WHERE user_id = ${buyer.id}`)[0].n).toBe(0);
    // 같은 주문 다시 승인해도 두 번 처리되지 않음
    const again = await F.POST(req({ paymentKey: "pk_1", orderId: order.code, amount: 23000 }));
    expect([200, 400]).toContain(again.status);
    expect((await sql`SELECT stock FROM products WHERE id = ${prodId}`)[0].stock).toBe(1);
    const N = await import("@/app/api/notifications/route");
    const n = await j(await N.GET());
    expect(n.body.unread).toBeGreaterThan(0);
  });
  it("운영자 상태 변경 순서 지키기, 배송 시작 후 고객 취소 불가", async () => {
    as(admin);
    const X = await import("@/app/api/admin/orders/[id]/route");
    expect((await X.PATCH(req({ status: "delivered" }, "PATCH"), ctx({ id: order.id }))).status).toBe(400);
    expect((await j(await X.PATCH(req({ status: "preparing" }, "PATCH"), ctx({ id: order.id })))).body.order.status).toBe("preparing");
    expect((await j(await X.PATCH(req({ status: "shipping" }, "PATCH"), ctx({ id: order.id })))).body.order.status).toBe("shipping");
    as(buyer);
    const K = await import("@/app/api/orders/[id]/cancel/route");
    expect((await K.POST(req({}), ctx({ id: order.id }))).status).toBe(400);
  });
  it("결제 후 배송 전 취소하면 환불 요청·재고 복구", async () => {
    as(buyer);
    const C = await import("@/app/api/cart/route");
    await C.PUT(req({ productId: prodId, qty: 1 }, "PUT"));
    const O = await import("@/app/api/orders/route");
    const o2 = (await j(await O.POST(req({ recipient: "구매자", phone: "01012345678", postcode: "13561", address: "경기 성남시 분당구 정자일로 1", addressDetail: "101호" })))).body.order;
    const F = await import("@/app/api/orders/confirm/route");
    await F.POST(req({ paymentKey: "pk_2", orderId: o2.code, amount: o2.total }));
    expect((await sql`SELECT stock FROM products WHERE id = ${prodId}`)[0].stock).toBe(0);
    const K = await import("@/app/api/orders/[id]/cancel/route");
    const r = await j(await K.POST(req({}), ctx({ id: o2.id })));
    expect(r.status).toBe(200); expect(r.body.order.status).toBe("cancelled");
    expect(tossCalls.some((c) => c.url.includes("/pk_2/cancel"))).toBe(true);
    expect((await sql`SELECT stock FROM products WHERE id = ${prodId}`)[0].stock).toBe(1);
  });
});

describe("업체 예약", () => {
  it("운영자가 업체 등록 → 보호자 신청 → 업체 확정·시간 제안 → 보호자 알림", async () => {
    as(admin);
    const B = await import("@/app/api/admin/businesses/route");
    const b = (await j(await B.POST(req({ name: "시험동물병원", kind: "vet", postcode: "13561", address: "경기 성남시 분당구 정자일로 1", addressDetail: "2층", phone: "0311234567", hours: "10~19", ownerEmail: "vet@example.com", active: true })))).body.business;
    expect(b.id).toBeTruthy(); expect(b.phone).toBe("031-123-4567"); expect(b.addressDetail).toBe("2층");
    expect((await B.POST(req({ name: "주소없음", kind: "vet", phone: "0311234567", ownerEmail: "x@example.com" }))).status).toBe(400);
    expect((globalThis.__MAILS ?? []).some((m) => m.to === "vet@example.com")).toBe(true);
    as(buyer);
    const S = await import("@/app/api/schedules/route");
    const s = (await j(await S.POST(req({ petId, kind: "vet", businessId: b.id, date: "2027-01-05", time: "11:00", status: "planned" })))).body.schedule;
    expect(s.status).toBe("requested"); // 업체 예약은 항상 신청 상태로 시작
    expect(s.businessName).toBe("시험동물병원");
    const PB = await import("@/app/api/partner/bookings/route");
    expect((await PB.GET()).status).toBe(403); // 보호자는 업체 화면 못 봄
    as(owner);
    const list = (await j(await PB.GET())).body.bookings;
    expect(list.map((x) => x.id)).toContain(s.id);
    const X = await import("@/app/api/partner/bookings/[id]/route");
    expect((await X.PATCH(req({ action: "propose", date: "bad" }, "PATCH"), ctx({ id: s.id }))).status).toBe(400);
    let r = await j(await X.PATCH(req({ action: "propose", date: "2027-01-06", time: "14:00", reply: "6일 오후 2시 어떠세요?" }, "PATCH"), ctx({ id: s.id })));
    expect(r.status).toBe(200);
    r = await j(await X.PATCH(req({ action: "confirm", reply: "확정했어요" }, "PATCH"), ctx({ id: s.id })));
    expect(r.status).toBe(200);
    as(buyer);
    const mine = (await j(await S.GET())).body.schedules.find((x) => x.id === s.id);
    expect(mine.status).toBe("planned"); expect(mine.date).toBe("2027-01-06"); expect(mine.reply).toBe("확정했어요");
    const N = await import("@/app/api/notifications/route");
    const n = (await j(await N.GET())).body;
    expect(n.notifications.some((x) => x.link === "/bookings")).toBe(true);
    expect((await N.POST(req({}))).status).toBe(200);
    expect((await j(await N.GET())).body.unread).toBe(0);
  });
});

describe("찜·알림", () => {
  it("찜한 상품의 가격 인하·품절 임박·재입고를 한 번씩 알린다", async () => {
    const W = await import("@/app/api/wishlist/route");
    const X = await import("@/app/api/admin/products/[id]/route");
    const M = await import("@/app/api/me/route");
    const patch = async (b) => { as(admin); return j(await X.PATCH(req(b, "PATCH"), ctx({ id: "p1" }))); };
    const got = async () => (await sql`SELECT title, body, link FROM notifications WHERE user_id = ${buyer.id} AND dedupe LIKE 'wish-%' ORDER BY created_at`).map((x) => x.title);
    as(buyer);
    expect((await W.PUT(req({ productId: "p1", on: true }, "PUT"))).status).toBe(200);
    expect((await W.PUT(req({ productId: "p5", on: true }, "PUT"))).status).toBe(404); // 보류 상품
    expect((await j(await W.GET())).body.ids).toEqual(["p1"]);
    await patch({ name: "데일리 케어 사료" }); expect(await got()).toEqual([]);
    await patch({ price: 33000 }); await patch({ price: 29000 }); expect(await got()).toEqual([]); // 올렸다 되돌린 가격은 할인이 아님
    await patch({ price: 25000 }); expect(await got()).toEqual(["찜한 상품 가격이 내려갔어요"]);
    expect((await sql`SELECT body, link FROM notifications WHERE user_id = ${buyer.id} AND dedupe = 'wish-price-p1-25000'`)[0]).toMatchObject({ body: "데일리 케어 사료 · 29,000원 → 25,000원", link: "/shop/p/p1" });
    await patch({ stock: 3 }); expect((await got()).at(-1)).toBe("찜한 상품이 얼마 남지 않았어요");
    await patch({ stock: 0 }); expect((await got()).length).toBe(2);
    await patch({ stock: 10 }); expect((await got()).at(-1)).toBe("찜한 상품이 다시 들어왔어요");
    as(buyer); await M.PATCH(req({ notifyWish: false }, "PATCH"));
    await patch({ price: 20000 }); expect((await got()).length).toBe(3); // 끄면 안 보냄
    // 다른 사람이 주문해 재고가 줄어도 알린다 / 본인 주문은 제외
    await sql`UPDATE users SET notify_wish = true WHERE id = ${buyer.id}`;
    await sql`DELETE FROM notifications WHERE user_id = ${buyer.id} AND dedupe LIKE 'wish-%'`;
    const { moveStock } = await import("@/lib/wish");
    const items = [{ productId: "p1", name: "", spec: "", price: 0, qty: 6 }];
    await moveStock(items, -1, buyer.id); expect(await got()).toEqual([]);
    await moveStock(items, 1, buyer.id); await moveStock(items, -1, owner.id); expect(await got()).toEqual(["찜한 상품이 얼마 남지 않았어요"]);
    expect((await sql`SELECT stock FROM products WHERE id = 'p1'`)[0].stock).toBe(4);
    as(buyer); await W.PUT(req({ productId: "p1", on: false }, "PUT"));
    expect((await j(await W.GET())).body.ids).toEqual([]);
  });
});

describe("댓글", () => {
  it("비밀글은 쓴 사람과 운영자만, 알림에는 내용이 없다", async () => {
    const C = await import("@/app/api/comments/route");
    const I = await import("@/app/api/comments/[id]/route");
    const A = await import("@/app/api/admin/comments/route");
    const list = async (u) => { as(u); return (await j(await C.GET(new Request("http://t/x?product=p2")))).body.comments; };
    as(null); expect((await C.POST(req({ productId: "p2", body: "x" }))).status).toBe(401);
    as(buyer);
    expect((await C.POST(req({ productId: "p2", body: "  " }))).status).toBe(400);
    expect((await C.POST(req({ productId: "p2", body: "가".repeat(501) }))).status).toBe(400);
    expect((await C.POST(req({ productId: "p5", body: "보류 상품" }))).status).toBe(404);
    const pub = (await j(await C.POST(req({ productId: "p2", body: "공개 질문" })))).body.id;
    const sec = (await j(await C.POST(req({ productId: "p2", body: "SECRET-010", secret: true })))).body.id;
    for (const u of [null, owner]) {
      const xs = await list(u);
      expect(JSON.stringify(xs)).not.toContain("SECRET-010");
      expect(xs.find((x) => x.id === sec)).toMatchObject({ hidden: true, body: "", canReply: false, author: "구*자" });
      expect(xs.find((x) => x.id === pub).body).toBe("공개 질문");
    }
    expect((await list(buyer)).find((x) => x.id === sec)).toMatchObject({ hidden: false, body: "SECRET-010", mine: true });
    // 남은 비밀글에 답글·고치기·지우기를 못 한다
    as(owner);
    expect((await C.POST(req({ parentId: sec, body: "엿보기" }))).status).toBe(404);
    expect((await I.PATCH(req({ body: "바꿈" }, "PATCH"), ctx({ id: pub }))).status).toBe(404);
    expect((await I.DELETE(req(undefined, "POST"), ctx({ id: pub }))).status).toBe(404);
    expect((await A.GET()).status).toBe(403);
    // 운영자는 보고 답글을 단다. 답글도 비밀
    as(admin);
    expect((await j(await A.GET())).body.comments.find((x) => x.id === sec)).toMatchObject({ body: "SECRET-010", waiting: true });
    expect((await C.POST(req({ parentId: sec, body: "REPLY-SECRET" }))).status).toBe(201);
    expect(JSON.stringify(await list(owner))).not.toContain("REPLY-SECRET");
    expect((await list(buyer)).find((x) => x.id === sec).replies[0]).toMatchObject({ body: "REPLY-SECRET", seller: true, author: "판매자", canDelete: false });
    const noti = JSON.stringify(await sql`SELECT title, body FROM notifications`);
    expect(noti).toContain("판매자가 답글을 달았어요"); expect(noti).toContain("새 비밀 댓글이 달렸어요"); expect(noti).not.toContain("SECRET");
    // 답글 달린 비밀글은 공개로 못 바꾼다, 공개글은 비밀로 바꿀 수 있다
    as(buyer);
    expect((await I.PATCH(req({ body: "SECRET-010", secret: false }, "PATCH"), ctx({ id: sec }))).status).toBe(400);
    expect((await I.PATCH(req({ body: "공개 질문 고침", secret: true }, "PATCH"), ctx({ id: pub }))).status).toBe(200);
    expect((await list(owner)).find((x) => x.id === pub)).toMatchObject({ hidden: true, body: "" });
    // 답글이 있으면 자리만 남고, 마지막 답글까지 지우면 사라진다
    as(buyer); expect((await I.DELETE(req(undefined, "POST"), ctx({ id: sec }))).status).toBe(200);
    const left = (await list(admin)).find((x) => x.id === sec); expect(left).toMatchObject({ deleted: true, body: "" });
    as(admin); await I.DELETE(req(undefined, "POST"), ctx({ id: left.replies[0].id }));
    expect((await list(admin)).some((x) => x.id === sec)).toBe(false);
    // 짧은 시간에 너무 많이 쓰면 막는다
    as(owner); const st = []; for (let i = 0; i < 6; i++) st.push((await C.POST(req({ productId: "p2", body: "연속" + i }))).status);
    expect(st).toEqual([201, 201, 201, 201, 201, 429]);
  });
});

describe("내 정보", () => {
  it("메일 알림 끄기·내보내기·탈퇴", async () => {
    as(buyer);
    const M = await import("@/app/api/me/route");
    await M.PATCH(req({ notifyMail: false }, "PATCH"));
    expect((await j(await M.GET())).body.user.notifyMail).toBe(false);
    const E = await import("@/app/api/me/export/route");
    const ex = await (await E.GET()).json();
    expect(ex.pets.length).toBe(1); expect(ex.orders.length).toBe(2);
    expect((await M.DELETE()).status).toBe(200);
    expect((await sql`SELECT count(*)::int n FROM pets WHERE user_id = ${buyer.id}`)[0].n).toBe(0);
  });
});

describe("입력 형식", () => {
  it("전화번호 '-' · 금액 ',' · 무게 g/kg", async () => {
    const F = await import("@/lib/format");
    const cases = { "01012345678": "010-1234-5678", "0101234": "010-123-4", "021234567": "02-123-4567", "0212345678": "02-1234-5678", "0311234567": "031-123-4567", "15881234": "1588-1234", "050712345678": "0507-1234-5678" };
    for (const [a, b] of Object.entries(cases)) expect(F.formatPhone(a)).toBe(b);
    expect(F.validPhone("010-1234-567")).toBe(true); expect(F.validPhone("010-12")).toBe(false);
    expect([F.comma("100"), F.comma("1000"), F.comma("1234567"), F.comma("0012")]).toEqual(["100", "1,000", "1,234,567", "12"]);
    expect([F.weightText(0.35), F.weightText(4.2), F.weightText(28)]).toEqual(["350g", "4.2kg", "28kg"]);
    expect(F.parseSpec("1.8kg")).toEqual({ amount: "1.8", unit: "kg" }); expect(F.joinSpec("1500", "g")).toBe("1,500g");
    expect(F.parseSpec("85g × 12개").unit).toBe("직접 입력");
  });
});
