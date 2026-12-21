import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import ShopPage from "../../page";
import { db } from "@/lib/db";
import { products, photoOf, won } from "@/lib/products";

type Props = { params: Promise<{ id: string }> };

async function find(id: string) {
  if (!process.env.DATABASE_URL) {
    const p = products.find((x) => x.id === id && photoOf(x.id));
    return p ? { name: p.name, desc: p.desc, price: p.price, imageUrl: photoOf(p.id) } : null;
  }
  const sql = await db();
  const r = (await sql`SELECT name, descr, price, image_url FROM products WHERE id = ${id} AND active`)[0];
  return r ? { name: String(r.name), desc: String(r.descr ?? ""), price: Number(r.price), imageUrl: r.image_url ? String(r.image_url) : null } : null;
}

// 공유 링크 미리보기(카카오톡 등): 상품 사진·이름·가격
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await find(id).catch(() => null);
  if (!p) return { title: "쇼핑 — PAWNOTE Care" };
  const description = `${won(p.price)}${p.desc ? ` · ${p.desc}` : ""}`;
  // webp를 못 읽는 앱이 있어 기본 사진은 jpg를 따로 둔다
  const img = p.imageUrl?.replace(/^\/products\/(p\d+)\.webp$/, "/products/og/$1.jpg");
  return {
    title: `${p.name} — PAWNOTE Care`, description,
    openGraph: { title: p.name, description, url: `/shop/p/${id}`, siteName: "PAWNOTE Care", locale: "ko_KR", type: "website", images: img ? [{ url: img, width: 800, height: 800 }] : undefined },
  };
}

async function Dynamic() { await connection(); return null; }

export default function ProductSharePage() {
  return <><ShopPage /><Suspense><Dynamic /></Suspense></>;
}
