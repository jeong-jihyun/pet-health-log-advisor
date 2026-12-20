import Link from "next/link";
import { notFound } from "next/navigation";
import Icon from "@/components/Icon";
import PetPhoto from "@/components/PetPhoto";
import { Age } from "@/components/Relative";
import PetTabs from "@/components/PetTabs";
import { pets, SPECIES_LABEL } from "@/lib/demo";

export function generateStaticParams() {
  return pets.map((p) => ({ id: p.id }));
}

export default async function PetDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pet = pets.find((p) => p.id === id);
  if (!pet) notFound();
  return (
    <>
      <div className="page-title">
        <Link href="/pets" className="btn btn--ghost btn--sm"><Icon name="back" size={16} /> 목록</Link>
        <button type="button" className="link" style={{ border: 0, background: "none" }} disabled title="2단계에서 연결됩니다">편집</button>
      </div>
      <div className="detail-grid">
        <section className="profile-hero">
          <div className="profile-hero__photo"><PetPhoto pet={pet} shape="wide" /></div>
          <div className="profile-hero__info">
            <h2>{pet.name}</h2>
            <div className="muted">{SPECIES_LABEL[pet.species]} · {pet.breed}</div>
            <div className="stats">
              <span className="stat">{pet.sex === "male" ? "남아" : "여아"}</span>
              <span className="stat"><Age birth={pet.birth} /></span>
              <span className="stat">{pet.weightKg}kg</span>
            </div>
          </div>
        </section>
        <div>
          <PetTabs petId={pet.id} />
        </div>
      </div>
    </>
  );
}
