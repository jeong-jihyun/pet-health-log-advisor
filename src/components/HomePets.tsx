"use client";
import Link from "next/link";
import Icon from "./Icon";
import PetPhoto from "./PetPhoto";
import { useSession } from "@/lib/session";
import { SPECIES_LABEL } from "@/lib/demo";

export default function HomePets() {
  const { pets, isDemo, user } = useSession();
  return (
    <>
      <div className="section-head">
        <h2>{isDemo ? "내 반려동물 (예시)" : "내 반려동물"}</h2>
        <Link href="/pets" className="link">모두 보기 <Icon name="chevron" size={14} /></Link>
      </div>
      <div className="pet-row">
        {pets.map((p, i) => (
          <Link key={p.id} href={`/pets/${p.id}`} className={`pet-chip${i === 0 ? " is-selected" : ""}`}>
            <PetPhoto pet={p} />
            <b className="ellipsis" style={{ maxWidth: 72 }}>{p.name}</b>
            {SPECIES_LABEL[p.species]}
          </Link>
        ))}
        <Link href={user ? "/pets/new" : "/login?next=/pets/new"} className="pet-chip">
          <span className="pet-chip__add"><Icon name="plus" size={22} /></span>
          <b>추가</b>
        </Link>
      </div>
    </>
  );
}

export function Greeting() {
  const { user } = useSession();
  return <p className="hello">좋은 하루예요, {user?.name ? `${user.name}님` : "보호자님"}</p>;
}
