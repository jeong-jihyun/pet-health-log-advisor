"use client";
import Link from "next/link";
import { useQueryParam } from "@/lib/care-client";
import Icon from "./Icon";
import { weightText } from "@/lib/format";
import PetPhoto from "./PetPhoto";
import { Age } from "./Relative";
import { DemoBanner } from "./LoginGate";
import { useSession } from "@/lib/session";
import { SPECIES_LABEL } from "@/lib/demo";

export default function PetList() {
  const t = useQueryParam("tab");
  const q = t ? `?tab=${encodeURIComponent(t)}` : "";
  const { pets, isDemo, loading } = useSession();
  return (
    <>
      <div className="page-title">
        <h1>내 반려동물</h1>
        <Link href={isDemo ? "/login?next=/pets/new" : "/pets/new"} className="btn btn--ghost btn--sm"><Icon name="plus" size={16} /> 추가</Link>
      </div>
      <DemoBanner next="/pets" />
      {loading ? (
        <div className="empty">불러오는 중…</div>
      ) : pets.length === 0 ? (
        <div className="card empty">
          <span className="ico ico--sand" style={{ margin: "0 auto 10px" }}><Icon name="paw" size={20} /></span>
          아직 등록한 반려동물이 없어요.
          <div style={{ marginTop: 14 }}><Link href="/pets/new" className="btn btn--primary btn--sm"><Icon name="plus" size={16} /> 첫 반려동물 등록</Link></div>
        </div>
      ) : (
        <div className="pet-grid">
          {pets.map((p) => (
            <Link key={p.id} href={`/pets/${p.id}${q}`} className="pet-card">
              <div className="pet-card__photo"><PetPhoto pet={p} shape="wide" /></div>
              <div className="pet-card__info">
                <div className="grow">
                  <h3 className="ellipsis">{p.name}{p.sample && <span className="tag tag--sample">시험</span>}</h3>
                  <div className="muted ellipsis">
                    {SPECIES_LABEL[p.species]}{p.breed ? ` · ${p.breed}` : ""}{p.birth ? <> · <Age birth={p.birth} /></> : null}{p.weightKg != null ? ` · ${weightText(p.weightKg)}` : ""}
                  </div>
                </div>
                <Icon name="chevron" size={18} className="chev" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
