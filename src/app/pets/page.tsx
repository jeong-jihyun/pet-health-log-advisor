import Link from "next/link";
import Icon from "@/components/Icon";
import PetPhoto from "@/components/PetPhoto";
import { Age } from "@/components/Relative";
import { pets, SPECIES_LABEL } from "@/lib/demo";

export const metadata = { title: "내 반려동물 — PAWNOTE Care" };

export default function PetsPage() {
  return (
    <>
      <div className="page-title">
        <h1>내 반려동물</h1>
        <button type="button" className="btn btn--ghost btn--sm" disabled title="2단계에서 연결됩니다">
          <Icon name="plus" size={16} /> 추가
        </button>
      </div>
      <div className="pet-grid">
        {pets.map((p) => (
          <Link key={p.id} href={`/pets/${p.id}`} className="pet-card">
            <div className="pet-card__photo"><PetPhoto pet={p} shape="wide" /></div>
            <div className="pet-card__info">
              <div className="grow">
                <h3>{p.name}</h3>
                <div className="muted ellipsis">{SPECIES_LABEL[p.species]} · {p.breed} · <Age birth={p.birth} /> · {p.weightKg}kg</div>
              </div>
              <Icon name="chevron" size={18} className="chev" />
            </div>
          </Link>
        ))}
      </div>
      <div className="notice">
        <Icon name="info" size={16} />
        <span>반려동물 추가·수정은 2단계(로그인·프로필 저장)에서 동작합니다.</span>
      </div>
    </>
  );
}
