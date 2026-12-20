import Icon from "./Icon";
import type { Pet } from "@/lib/demo";

// 사진이 들어오기 전까지 보여 줄 자리(파스텔 바탕 + 발바닥). 사용자가 만든 그림으로 교체 예정.
export default function PetPhoto({ pet, shape = "round", label }: { pet: Pick<Pet, "name" | "tone">; shape?: "round" | "wide"; label?: string }) {
  return (
    <div className={`pet-photo pet-photo--${shape} tone-${pet.tone}`} role="img" aria-label={label ?? `${pet.name} 사진 자리`}>
      <Icon name="paw" size={shape === "round" ? 26 : 44} />
      {shape === "wide" && <span className="pet-photo__hint">사진 준비 중</span>}
    </div>
  );
}
