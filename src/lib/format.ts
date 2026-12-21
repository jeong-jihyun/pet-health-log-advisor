// 입력·표시 공용 형식: 전화번호 '-', 금액 ',', 무게 g/kg
export const digits = (v: string) => v.replace(/\D/g, "");

/** 전화번호 자릿수에 맞춰 '-' 넣기: 02-123-4567, 031-123-4567, 010-1234-5678, 1588-1234, 0507-1234-5678 */
export function formatPhone(v: string): string {
  const d = digits(v);
  const cut = (a: number, b: number, max: number) => {
    const s = d.slice(0, max);
    return [s.slice(0, a), s.slice(a, b), s.slice(b)].filter(Boolean).join("-");
  };
  if (/^1[5-9]/.test(d)) return cut(4, 8, 8);
  if (d.startsWith("02")) return d.length <= 9 ? cut(2, 5, 9) : cut(2, 6, 10);
  if (/^050/.test(d)) return d.length <= 11 ? cut(4, 7, 11) : cut(4, 8, 12);
  return d.length <= 10 ? cut(3, 6, 10) : cut(3, 7, 11);
}
export function validPhone(v: string): boolean {
  const d = digits(v);
  return /^(02\d{7,8}|0(1[016789]|[3-6]\d|70|80)\d{7,8}|050\d{8,9}|1[5-9]\d{6})$/.test(d);
}

export const comma = (v: string | number) => {
  const d = digits(String(v)).replace(/^0+(?=\d)/, "");
  return d.replace(/\B(?=(\d{3})+$)/g, ",");
};

/** 몸무게 표시: 1kg 미만은 g, 이상은 kg */
export function weightText(kg: number): string {
  if (kg < 1) return `${Math.round(kg * 1000).toLocaleString("ko-KR")}g`;
  return `${Math.round(kg * 1000) / 1000}kg`;
}

/** 상품 용량: "2kg" ↔ { amount: "2", unit: "kg" }. 숫자+단위 모양이 아니면 직접 입력 */
export const SPEC_UNITS = ["g", "kg", "ml", "L", "개", "매", "직접 입력"] as const;
export type SpecUnit = (typeof SPEC_UNITS)[number];
export function parseSpec(spec: string): { amount: string; unit: SpecUnit } {
  const m = spec.trim().match(/^([\d,]+(?:\.\d+)?)\s*(g|kg|ml|L|개|매)$/);
  return m ? { amount: m[1].replace(/,/g, ""), unit: m[2] as SpecUnit } : { amount: spec, unit: spec ? "직접 입력" : "g" };
}
export const joinSpec = (amount: string, unit: SpecUnit) => {
  const a = amount.trim();
  if (!a || unit === "직접 입력") return a;
  const [i, f] = a.split(".");
  return `${comma(i)}${f ? `.${f}` : ""}${unit}`;
};
export const fullAddress = (a: { postcode?: string; address: string; addressDetail?: string }) =>
  [a.postcode ? `(${a.postcode})` : "", a.address, a.addressDetail ?? ""].filter(Boolean).join(" ");
