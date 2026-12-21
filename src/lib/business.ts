import { formatPhone, validPhone } from "./format";

export type BusinessKind = "vet" | "grooming" | "hotel";
export type Business = { id: string; name: string; kind: BusinessKind; postcode: string; address: string; addressDetail: string; phone: string; hours: string; ownerEmail?: string; active: boolean };
export const BUSINESS_KIND: Record<BusinessKind, string> = { vet: "동물병원", grooming: "미용·그루밍", hotel: "호텔·돌봄" };
export const rowToBusiness = (r: Record<string, unknown>, withOwner = false): Business => ({
  id: String(r.id), name: String(r.name), kind: r.kind as BusinessKind, postcode: String(r.postcode ?? ""), address: String(r.address ?? ""), addressDetail: String(r.address_detail ?? ""), phone: formatPhone(String(r.phone ?? "")),
  hours: String(r.hours ?? ""), active: !!r.active, ...(withOwner ? { ownerEmail: String(r.owner_email) } : {}),
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateBusiness(b: Record<string, unknown>) {
  const s = (k: string, n: number) => String(b[k] ?? "").trim().slice(0, n);
  const errors: Record<string, string> = {};
  const name = s("name", 40); if (!name) errors.name = "업체 이름을 적어 주세요.";
  const kind = String(b.kind) in BUSINESS_KIND ? String(b.kind) : ""; if (!kind) errors.kind = "종류를 골라 주세요.";
  const ownerEmail = s("ownerEmail", 120).toLowerCase(); if (!EMAIL.test(ownerEmail)) errors.ownerEmail = "업체 담당자 메일을 확인해 주세요.";
  const phone = formatPhone(s("phone", 20)); if (!validPhone(phone)) errors.phone = "전화번호 자릿수를 확인해 주세요. 예: 031-123-4567";
  const postcode = s("postcode", 5), address = s("address", 120);
  if (!/^\d{5}$/.test(postcode) || address.length < 5) errors.address = "‘주소 검색’으로 업체 주소를 골라 주세요.";
  return { errors, value: { name, kind, ownerEmail, postcode, address, addressDetail: s("addressDetail", 60), phone, hours: s("hours", 120), active: b.active !== false } };
}

