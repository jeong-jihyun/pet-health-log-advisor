"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Icon from "./Icon";
import { PRODUCT_CATS, products, won, type Product } from "@/lib/demo";

const TONES = ["sage", "blue", "lav", "sand"] as const;

export default function ShopBrowser() {
  const initial = useSearchParams().get("cat") as Product["cat"] | null;
  const [cat, setCat] = useState<Product["cat"] | "all">(initial ?? "all");
  const [q, setQ] = useState("");
  const list = products.filter((p) => (cat === "all" || p.cat === cat) && (p.name + p.desc).includes(q.trim()));
  return (
    <>
      <label className="search">
        <Icon name="search" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="상품을 검색해 보세요" aria-label="상품 검색" />
      </label>
      <div className="chips">
        <button type="button" className={`chip${cat === "all" ? " is-active" : ""}`} onClick={() => setCat("all")}>전체</button>
        {PRODUCT_CATS.map((c) => (
          <button key={c.id} type="button" className={`chip${cat === c.id ? " is-active" : ""}`} onClick={() => setCat(c.id)}>{c.label}</button>
        ))}
      </div>
      <div className="section-head"><h2>추천 아이템</h2><span className="muted">{list.length}개</span></div>
      {list.length ? (
        <div className="shop-grid">
          {list.map((p, i) => (
            <div key={p.id} className="product-card">
              <div className={`product-card__photo pet-photo tone-${TONES[i % 4]}`} role="img" aria-label={`${p.name} 사진 자리`}><Icon name="bag" size={30} /></div>
              <b className="ellipsis">{p.name}</b>
              <small className="ellipsis">{p.desc}</small>
              <div className="price">{won(p.price)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty">찾는 상품이 없어요. 다른 말로 검색해 보세요.</div>
      )}
      <div className="notice">
        <Icon name="info" size={16} />
        <span>상품과 가격은 예시이며 실제 판매·결제는 되지 않아요.</span>
      </div>
    </>
  );
}
