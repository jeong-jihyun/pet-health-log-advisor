import Icon from "./Icon";
import type { Pet } from "@/lib/demo";

// 사진이 있으면 사진, 없으면 파스텔 바탕 + 발바닥 자리 표시
export default function PetPhoto({ pet, shape = "round", label }: { pet: Pick<Pet, "name" | "tone" | "photo">; shape?: "round" | "wide"; label?: string }) {
  if (pet.photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={pet.photo} alt={label ?? pet.name} className={`pet-photo pet-photo--${shape} pet-photo--img tone-${pet.tone}`} />;
  }
  return (
    <div className={`pet-photo pet-photo--${shape} tone-${pet.tone}`} role="img" aria-label={label ?? `${pet.name} 사진 자리`}>
      <Icon name="paw" size={shape === "round" ? 26 : 44} />
      {shape === "wide" && <span className="pet-photo__hint">사진 준비 중</span>}
    </div>
  );
}
