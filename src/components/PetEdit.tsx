"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import Icon from "./Icon";
import PetForm from "./PetForm";
import { NeedLogin } from "./LoginGate";
import { useSession } from "@/lib/session";

export default function PetEdit() {
  const { id } = useParams<{ id: string }>();
  const { user, pets, loading } = useSession();
  const pet = pets.find((p) => p.id === id);
  return (
    <>
      <div className="page-title">
        <Link href={`/pets/${id}`} className="btn btn--ghost btn--sm"><Icon name="back" size={16} /> 돌아가기</Link>
      </div>
      <h1 className="headline" style={{ fontSize: 24 }}>프로필 고치기</h1>
      {loading ? <div className="empty">불러오는 중…</div>
        : !user ? <NeedLogin next={`/pets/${id}/edit`} />
        : pet ? <PetForm pet={pet} />
        : <div className="card empty">반려동물을 찾을 수 없어요.</div>}
    </>
  );
}
