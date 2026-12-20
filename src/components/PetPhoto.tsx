import Icon from "./Icon";

type PhotoPet = { name: string; tone: "sage" | "blue" | "lav" | "sand"; photo?: string | null; photoUrl?: string | null };

// 사진이 있으면 사진, 없으면 파스텔 바탕 + 발바닥 자리 표시
export default function PetPhoto({ pet, shape = "round", label }: { pet: PhotoPet; shape?: "round" | "wide"; label?: string }) {
  const src = pet.photoUrl ?? pet.photo;
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={label ?? pet.name} className={`pet-photo pet-photo--${shape} pet-photo--img tone-${pet.tone}`} />;
  }
  return (
    <div className={`pet-photo pet-photo--${shape} tone-${pet.tone}`} role="img" aria-label={label ?? `${pet.name} 사진 없음`}>
      <Icon name="paw" size={shape === "round" ? 26 : 44} />
    </div>
  );
}
