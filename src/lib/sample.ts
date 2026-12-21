// 시험 데이터: 반려동물 4마리와 건강 기록·일정·루틴·사진·장바구니를 오늘 날짜 기준으로 만든다.
// 로그인 사용자에게는 '시험' 표시(pets.sample=true)를 달아 넣고, 로그인 전 예시 화면에도 같은 내용을 쓴다.
// 증상·수치는 응급·주의 안내가 뜨지 않도록 잔잔하게 만든 예시다(진단 아님).
import type { PetInput } from "./pet";
import type { HealthInput } from "./health";
import type { Routine, Schedule } from "./care";

export type SampleKey = "bori" | "nabi" | "coco" | "dubu";
export type SamplePet = { key: SampleKey; demoId: string; pet: PetInput; health: HealthInput[]; schedules: Omit<Schedule, "id" | "petId">[]; routines: Omit<Routine, "id" | "petId" | "doneOn">[]; photos: { url: string; caption: string; daysAgo: number }[] };

/** YYYY-MM-DD 에서 n일 더한 날짜 */
export function addDays(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

// 같은 날이면 늘 같은 값이 나오는 작은 난수
function rand(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

type HealthPlan = { base: number; drift: number; every: number; spanDays: number; seed: number; events: Record<number, Partial<HealthInput>> };

function healthSeries(today: string, p: HealthPlan): HealthInput[] {
  const r = rand(p.seed);
  const out: HealthInput[] = [];
  for (let ago = p.spanDays; ago >= 1; ago -= p.every) {
    const t = (p.spanDays - ago) / p.spanDays;
    const w = Math.round((p.base + p.drift * t + (r() - 0.5) * p.base * 0.012) * 100) / 100;
    const ev = p.events[ago] ?? {};
    out.push({
      date: addDays(today, -ago), weightKg: w, condition: r() < 0.8 ? "good" : "ok",
      symptoms: [], vaccine: "", nextVaccine: null, note: "", ...ev,
    });
  }
  return out;
}

export function buildSample(today: string): SamplePet[] {
  const d = (n: number) => addDays(today, n);
  return [
    {
      key: "bori", demoId: "buddy",
      pet: { name: "보리", species: "dog", breed: "골든 리트리버", sex: "male", neutered: true, birth: "2023-04", weightKg: 28.3, photoUrl: "/illust/buddy.webp", memo: "산책을 아주 좋아해요. 비 오는 날엔 실내 놀이로 바꿔요.", tone: "sand" },
      health: healthSeries(today, { base: 28.6, drift: -0.4, every: 7, spanDays: 119, seed: 11, events: {
        112: { vaccine: "종합백신", nextVaccine: d(253), note: "접종 후 하루 쉬었어요" },
        84: { condition: "ok", symptoms: ["식욕부진"], note: "사료를 반쯤 남겼어요" },
        56: { note: "목욕하고 털 말림" },
        42: { vaccine: "광견병", nextVaccine: d(323) },
        21: { condition: "ok", symptoms: ["구토"], note: "풀을 먹고 한 번 토했어요. 그 뒤로는 괜찮아요" },
        7: { note: "산책 50분, 공놀이" },
      } }),
      schedules: [
        { kind: "checkup", place: "우리동네 동물병원", date: d(-95), time: "10:00", status: "done", note: "혈액 검사 함께" },
        { kind: "grooming", place: "케어 살롱", date: d(-60), time: "14:00", status: "done", note: "" },
        { kind: "vaccine", place: "우리동네 동물병원", date: d(-42), time: "11:00", status: "done", note: "광견병" },
        { kind: "grooming", place: "케어 살롱", date: d(-18), time: "15:30", status: "done", note: "발 털 정리" },
        { kind: "checkup", place: "우리동네 동물병원", date: d(7), time: "10:00", status: "planned", note: "정기 검진" },
        { kind: "grooming", place: "케어 살롱", date: d(14), time: "14:00", status: "requested", note: "목욕·발톱" },
      ],
      routines: [
        { kind: "walk", title: "아침 산책", repeat: "daily", time: "08:00" },
        { kind: "meal", title: "아침 식사", repeat: "daily", time: "09:00" },
        { kind: "walk", title: "저녁 산책", repeat: "daily", time: "19:30" },
        { kind: "groom", title: "빗질", repeat: "weekly", time: "21:00" },
      ],
      photos: [
        { url: "/illust/buddy.webp", caption: "공원에서", daysAgo: 3 },
        { url: "/illust/hero.webp", caption: "햇살 낮잠", daysAgo: 30 },
      ],
    },
    {
      key: "nabi", demoId: "lily",
      pet: { name: "나비", species: "cat", breed: "코리안 숏헤어", sex: "female", neutered: true, birth: "2024-02", weightKg: 4.2, photoUrl: "/illust/lily.webp", memo: "창가 자리를 좋아해요. 물을 적게 마셔서 습식을 섞어 줘요.", tone: "lav" },
      health: healthSeries(today, { base: 4.15, drift: 0.08, every: 10, spanDays: 120, seed: 23, events: {
        110: { vaccine: "고양이 종합백신", nextVaccine: d(255) },
        70: { condition: "ok", note: "털 뭉치를 토했어요", symptoms: ["구토"] },
        30: { note: "스크래처 새로 놓아 줌" },
      } }),
      schedules: [
        { kind: "vaccine", place: "고양이 전문 병원", date: d(-110), time: "11:30", status: "done", note: "" },
        { kind: "vet", place: "고양이 전문 병원", date: d(-25), time: "16:00", status: "done", note: "눈곱 확인" },
        { kind: "checkup", place: "고양이 전문 병원", date: d(21), time: "11:00", status: "requested", note: "" },
        { kind: "vet", place: "고양이 전문 병원", date: d(-5), time: "10:30", status: "cancelled", note: "일정이 겹쳐 취소" },
      ],
      routines: [
        { kind: "meal", title: "습식 섞어 주기", repeat: "daily", time: "08:30" },
        { kind: "play", title: "낚싯대 놀이", repeat: "daily", time: "20:00" },
        { kind: "other", title: "화장실 모래 청소", repeat: "daily", time: "22:00" },
      ],
      photos: [{ url: "/illust/lily.webp", caption: "창가에서", daysAgo: 6 }],
    },
    {
      key: "coco", demoId: "coco",
      pet: { name: "코코", species: "rabbit", breed: "홀랜드 롭", sex: "female", neutered: false, birth: "2025-05", weightKg: 1.8, photoUrl: "/illust/coco.webp", memo: "건초를 늘 넉넉히 채워 둬요.", tone: "sage" },
      health: healthSeries(today, { base: 1.6, drift: 0.2, every: 14, spanDays: 112, seed: 37, events: {
        56: { note: "털갈이 시작" },
        14: { note: "사과 칩 한 조각" },
      } }),
      schedules: [
        { kind: "checkup", place: "특수동물 병원", date: d(-80), time: "13:00", status: "done", note: "첫 건강검진" },
        { kind: "grooming", place: "말랑 미용실", date: d(28), time: "11:00", status: "planned", note: "발톱 정리" },
      ],
      routines: [
        { kind: "meal", title: "건초 채우기", repeat: "daily", time: "08:00" },
        { kind: "groom", title: "털 빗기", repeat: "weekly", time: "" },
      ],
      photos: [{ url: "/illust/coco.webp", caption: "건초 먹는 중", daysAgo: 12 }],
    },
    {
      key: "dubu", demoId: "dubu",
      pet: { name: "두부", species: "dog", breed: "말티즈", sex: "male", neutered: true, birth: "2019-09", weightKg: 3.4, photoUrl: null, memo: "나이가 있어 계단을 조심해요.", tone: "blue" },
      health: healthSeries(today, { base: 3.45, drift: -0.05, every: 7, spanDays: 84, seed: 41, events: {
        77: { vaccine: "켄넬코프", nextVaccine: d(288) },
        49: { condition: "ok", symptoms: ["기침"], note: "아침에 두어 번 기침" },
        35: { note: "양치 잘 참았어요" },
        14: { condition: "ok", note: "날이 추워 산책 짧게" },
      } }),
      schedules: [
        { kind: "vet", place: "튼튼 동물의료센터", date: d(-49), time: "17:00", status: "done", note: "기침 상담" },
        { kind: "vaccine", place: "튼튼 동물의료센터", date: d(-77), time: "10:30", status: "done", note: "" },
        { kind: "checkup", place: "튼튼 동물의료센터", date: d(3), time: "09:30", status: "planned", note: "노령견 검진" },
        { kind: "grooming", place: "말랑 미용실", date: d(45), time: "13:30", status: "requested", note: "" },
      ],
      routines: [
        { kind: "walk", title: "짧은 산책", repeat: "daily", time: "10:00" },
        { kind: "groom", title: "양치", repeat: "daily", time: "21:30" },
        { kind: "other", title: "발톱 확인", repeat: "monthly", time: "" },
      ],
      photos: [],
    },
  ];
}

/** 시험 데이터를 넣을 때 장바구니에도 담아 두는 상품 */
export const SAMPLE_CART = [
  { productId: "p1", qty: 1 },
  { productId: "p17", qty: 2 },
  { productId: "p36", qty: 1 },
];
