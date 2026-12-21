"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useSession } from "./session";
import { demoRoutines, demoSchedules, localToday, type CartItem, type Photo, type Routine, type Schedule } from "./care";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { cache: "no-store", ...init, headers: init?.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.message ?? j.error ?? "fail"), { code: j.error, errors: j.errors, status: r.status });
  return j as T;
}
export const send = (url: string, method: string, body?: unknown) => api<Record<string, unknown>>(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });

/** 서버 목록을 불러오고, 로그인 전에는 예시를 돌려준다 */
function useList<T>(url: string | null, key: string, demo: () => T[]) {
  const { isDemo, loading } = useSession();
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    if (!url) return;
    api<Record<string, T[]>>(url).then((d) => setItems(d[key] ?? [])).catch(() => setError("불러오지 못했어요. 잠시 뒤 다시 열어 주세요."));
  }, [url, key]);
  useEffect(() => { if (!loading && !isDemo) load(); }, [loading, isDemo, load]);
  return { isDemo, items: isDemo ? demo() : items, setItems, error, reload: load };
}

const demoCache: { day?: string; s?: Schedule[]; r?: Routine[] } = {};
function demo() {
  const day = localToday();
  if (demoCache.day !== day) Object.assign(demoCache, { day, s: demoSchedules(day), r: demoRoutines(day) });
  return demoCache as Required<typeof demoCache>;
}
export const useSchedules = () => useList<Schedule>("/api/schedules", "schedules", () => demo().s);
export const useRoutines = () => useList<Routine>("/api/routines", "routines", () => demo().r);
export const usePhotos = (petId: string) => useList<Photo>(`/api/pets/${petId}/photos`, "photos", () => []);
export const useWish = () => useList<string>("/api/wishlist", "ids", () => []);
export const useCart = () => useList<CartItem>("/api/cart", "items", () => []);

// 사진을 긴 변 1280px webp로 줄여 올리고 주소를 받는다
export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("type");
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob: Blob = await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("encode"))), "image/webp", 0.85));
  const fd = new FormData();
  fd.append("file", new File([blob], "photo.webp", { type: "image/webp" }));
  const j = await api<{ url: string }>("/api/upload", { method: "POST", body: fd });
  return j.url;
}

// 오늘 날짜(보호자 기기 기준). 미리 그리는 단계에서는 ""(아직 모름)
const noop = () => () => {};
export function useToday() {
  return useSyncExternalStore(noop, () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, () => "");
}

const noSub = noop;
/** 주소의 ?이름=값 을 읽는다(서버에서는 null). 화면 첫 탭·신청 창 열기에 사용 */
export function useQueryParam(name: string): string | null {
  return useSyncExternalStore(noSub, () => new URLSearchParams(location.search).get(name), () => null);
}
/** 브라우저에서만 참인 값(서버·첫 렌더는 false) */
export function useClientFlag(read: () => boolean): boolean {
  return useSyncExternalStore(noSub, read, () => false);
}
