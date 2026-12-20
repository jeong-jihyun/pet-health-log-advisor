// 1단계 시연용 예시 데이터. 2단계부터 로그인·서버 저장 데이터로 바뀝니다.
export type Species = "dog" | "cat" | "rabbit" | "other";

export type Pet = {
  id: string;
  name: string;
  species: Species;
  breed: string;
  sex: "male" | "female";
  birth: string; // YYYY-MM
  weightKg: number;
  tone: "sage" | "blue" | "lav" | "sand";
  photo?: string;
};

export type Booking = {
  id: string;
  petId: string;
  kind: "vet" | "vaccine" | "grooming" | "checkup";
  place: string;
  date: string; // YYYY-MM-DD
  time: string;
  status: "requested" | "planned" | "done";
};

export const SPECIES_LABEL: Record<Species, string> = {
  dog: "강아지",
  cat: "고양이",
  rabbit: "토끼",
  other: "기타",
};

export const BOOKING_LABEL: Record<Booking["kind"], string> = {
  vet: "동물병원 진료",
  vaccine: "예방접종",
  grooming: "그루밍",
  checkup: "정기 건강검진",
};

export const STATUS_LABEL: Record<Booking["status"], string> = {
  requested: "신청",
  planned: "예정",
  done: "완료",
};

export const pets: Pet[] = [
  { id: "buddy", name: "보리", species: "dog", breed: "골든 리트리버", sex: "male", birth: "2023-04", weightKg: 28, tone: "sand", photo: "/illust/buddy.webp" },
  { id: "lily", name: "나비", species: "cat", breed: "코리안 숏헤어", sex: "female", birth: "2024-02", weightKg: 4.2, tone: "lav", photo: "/illust/lily.webp" },
  { id: "coco", name: "코코", species: "rabbit", breed: "홀랜드 롭", sex: "female", birth: "2025-05", weightKg: 1.8, tone: "sage", photo: "/illust/coco.webp" },
];

export const bookings: Booking[] = [
  { id: "b1", petId: "buddy", kind: "checkup", place: "우리동네 동물병원", date: "2026-12-28", time: "오전 10:00", status: "planned" },
  { id: "b2", petId: "buddy", kind: "grooming", place: "케어 살롱", date: "2027-01-04", time: "오후 2:00", status: "planned" },
  { id: "b3", petId: "lily", kind: "vaccine", place: "우리동네 동물병원", date: "2027-01-15", time: "오전 11:00", status: "requested" },
];

export type Product = { id: string; name: string; desc: string; price: number; cat: "food" | "snack" | "care" | "goods" };

export const PRODUCT_CATS: { id: Product["cat"]; label: string }[] = [
  { id: "food", label: "사료" },
  { id: "snack", label: "간식" },
  { id: "care", label: "케어" },
  { id: "goods", label: "용품" },
];

export const products: Product[] = [
  { id: "p1", name: "데일리 케어 사료", desc: "균형 잡힌 매일 식사", price: 29000, cat: "food" },
  { id: "p2", name: "동결건조 닭가슴살", desc: "훈련 보상용 한입 간식", price: 9800, cat: "snack" },
  { id: "p3", name: "저자극 샴푸", desc: "목욕 후 촉촉한 털 관리", price: 15000, cat: "care" },
  { id: "p4", name: "플레이 토이", desc: "실내 놀이 시간에", price: 12000, cat: "goods" },
  { id: "p5", name: "그레인프리 사료", desc: "곡물 없는 레시피", price: 34000, cat: "food" },
  { id: "p6", name: "치석 관리 껌", desc: "씹는 재미와 입 냄새 관리", price: 11000, cat: "snack" },
];

export function petAge(birth: string, today = new Date()) {
  const [y, m] = birth.split("-").map(Number);
  const months = (today.getFullYear() - y) * 12 + (today.getMonth() + 1 - m);
  if (months < 12) return `${Math.max(months, 0)}개월`;
  return `${Math.floor(months / 12)}살`;
}

export function won(n: number) {
  return `₩${n.toLocaleString("ko-KR")}`;
}

export function dday(date: string, today = new Date()) {
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const d = new Date(date + "T00:00:00").getTime();
  const diff = Math.round((d - t) / 86400000);
  if (diff === 0) return "오늘";
  return diff > 0 ? `D-${diff}` : `${-diff}일 지남`;
}
