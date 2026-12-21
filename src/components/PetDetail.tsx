"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import Icon from "./Icon";
import { weightText } from "@/lib/format";
import PetPhoto from "./PetPhoto";
import PetTabs from "./PetTabs";
import { Age } from "./Relative";
import { DemoBanner } from "./LoginGate";
import { useSession } from "@/lib/session";
import { SPECIES_LABEL } from "@/lib/demo";
import { SEX_LABEL } from "@/lib/pet";

export default function PetDetail() {
  const { id } = useParams<{ id: string }>();
  const { pets, loading, isDemo } = useSession();
  const pet = pets.find((p) => p.id === id);
  if (loading) return <div className="empty">불러오는 중…</div>;
  if (!pet) return (
    <div className="card empty">
      반려동물을 찾을 수 없어요.
      <div style={{ marginTop: 12 }}><Link href="/pets" className="btn btn--ghost btn--sm">목록으로</Link></div>
    </div>
  );
  return (
    <>
      <div className="page-title">
        <Link href="/pets" className="btn btn--ghost btn--sm"><Icon name="back" size={16} /> 목록</Link>
        {!isDemo && <Link href={`/pets/${pet.id}/edit`} className="link">편집</Link>}
      </div>
      <DemoBanner next={`/pets`} />
      <div className="detail-grid">
        <section className="profile-hero">
          <div className="profile-hero__photo"><PetPhoto pet={pet} shape="wide" /></div>
          <div className="profile-hero__info">
            <h2>{pet.name}</h2>
            <div className="muted">{SPECIES_LABEL[pet.species]}{pet.breed ? ` · ${pet.breed}` : ""}</div>
            <div className="stats">
              <span className="stat">{SEX_LABEL[pet.sex]}{pet.neutered ? " · 중성화" : ""}</span>
              {pet.birth && <span className="stat"><Age birth={pet.birth} /></span>}
              {pet.weightKg != null && <span className="stat">{weightText(pet.weightKg)}</span>}
            </div>
            {pet.memo && <p className="muted" style={{ margin: "12px 0 0", whiteSpace: "pre-wrap" }}>{pet.memo}</p>}
          </div>
        </section>
        <div><PetTabs petId={pet.id} petName={pet.name} /></div>
      </div>
    </>
  );
}
