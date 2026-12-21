export type BusinessKind = "vet" | "grooming" | "hotel";
export type Business = { id: string; name: string; kind: BusinessKind; address: string; phone: string; hours: string; ownerEmail?: string; active: boolean };
export const BUSINESS_KIND: Record<BusinessKind, string> = { vet: "동물병원", grooming: "미용·그루밍", hotel: "호텔·돌봄" };
export const rowToBusiness = (r: Record<string, unknown>, withOwner = false): Business => ({
  id: String(r.id), name: String(r.name), kind: r.kind as BusinessKind, address: String(r.address ?? ""), phone: String(r.phone ?? ""),
  hours: String(r.hours ?? ""), active: !!r.active, ...(withOwner ? { ownerEmail: String(r.owner_email) } : {}),
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validateBusiness(b: Record<string, unknown>) {
  const s = (k: string, n: number) => String(b[k] ?? "").trim().slice(0, n);
  const errors: Record<string, string> = {};
  const name = s("name", 40); if (!name) errors.name = "업체 이름을 적어 주세요.";
  const kind = String(b.kind) in BUSINESS_KIND ? String(b.kind) : ""; if (!kind) errors.kind = "종류를 골라 주세요.";
  const ownerEmail = s("ownerEmail", 120).toLowerCase(); if (!EMAIL.test(ownerEmail)) errors.ownerEmail = "업체 담당자 메일을 확인해 주세요.";
  return { errors, value: { name, kind, ownerEmail, address: s("address", 120), phone: s("phone", 20), hours: s("hours", 120), active: b.active !== false } };
}

