"use client";
import Link from "next/link";
import Icon from "@/components/Icon";
import PetForm from "@/components/PetForm";
import { NeedLogin } from "@/components/LoginGate";
import { useSession } from "@/lib/session";

export default function NewPet() {
  const { user, loading } = useSession();
  return (
    <>
      <div className="page-title">
        <Link href="/pets" className="btn btn--ghost btn--sm"><Icon name="back" size={16} /> 목록</Link>
      </div>
      <h1 className="headline" style={{ fontSize: 24 }}>반려동물 등록</h1>
      {loading ? <div className="empty">불러오는 중…</div> : user ? <PetForm /> : <NeedLogin next="/pets/new" />}
    </>
  );
}
