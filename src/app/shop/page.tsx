import { Suspense } from "react";
import ShopBrowser from "@/components/ShopBrowser";
import { TOSS_CLIENT_KEY } from "@/lib/toss";

export const metadata = { title: "쇼핑 — PAWNOTE Care" };

export default function ShopPage() {
  return (
    <>
      <div className="eyebrow">PET LIFESTYLE SHOP</div>
      <h1 className="headline">우리 아이를 위한<br /><span>작은 선물.</span></h1>
      <Suspense fallback={<div className="empty">불러오는 중…</div>}>
        <ShopBrowser tossClientKey={TOSS_CLIENT_KEY} />
      </Suspense>
    </>
  );
}
