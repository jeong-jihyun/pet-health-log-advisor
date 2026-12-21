// 상품 그림(SVG). 외부 사진·상표 없이 디자인 토큰 색으로 그린다.
import type { ArtKind, Tone } from "@/lib/products";

const ACCENT: Record<Tone, string> = { sage: "var(--green)", blue: "var(--sky)", lav: "var(--purple)", sand: "var(--caramel)", rose: "var(--coral)" };

function Shape({ kind }: { kind: ArtKind }) {
  switch (kind) {
    case "bag": return (<>
      <path d="M38 20h44l6 56H32z" className="pa-fill" /><path d="M38 20l-3-6h50l-3 6" />
      {/* 발바닥 무늬(얼굴처럼 보이지 않게 발가락 4개 + 큰 발바닥) */}
      <ellipse cx="60" cy="52" rx="8" ry="6.5" className="pa-soft" /><circle cx="50" cy="43" r="3.2" className="pa-soft" /><circle cx="56" cy="38.5" r="3.2" className="pa-soft" /><circle cx="64" cy="38.5" r="3.2" className="pa-soft" /><circle cx="70" cy="43" r="3.2" className="pa-soft" />
      <path d="M42 68h36" /></>);
    case "can": return (<>
      <ellipse cx="60" cy="30" rx="24" ry="7" className="pa-fill" /><path d="M36 30v34c0 4 11 7 24 7s24-3 24-7V30" className="pa-fill" />
      <path d="M36 42c0 4 11 7 24 7s24-3 24-7" className="pa-soft-line" /><path d="M50 58c4-5 12-5 16 0-4 5-12 5-16 0zM66 58l5-4v8z" /></>);
    case "pouch": return (<>
      <path d="M40 18h40l-2 8 4 46c0 3-2 5-5 5H43c-3 0-5-2-5-5l4-46z" className="pa-fill" /><path d="M40 26h40" />
      <rect x="48" y="40" width="24" height="18" rx="6" className="pa-soft" /><path d="M54 49h12" /></>);
    case "bone": return (<path d="M36 38a7 7 0 1 1 8-9l32 0a7 7 0 1 1 8 9 7 7 0 1 1-8 9H44a7 7 0 1 1-8-9z" className="pa-fill" transform="translate(0 8)" />);
    case "stick": return (<>
      <rect x="28" y="30" width="64" height="12" rx="6" className="pa-fill" transform="rotate(-12 60 36)" />
      <rect x="30" y="48" width="58" height="12" rx="6" className="pa-soft" transform="rotate(8 60 54)" /></>);
    case "jar": return (<>
      <rect x="44" y="14" width="32" height="9" rx="3" className="pa-soft" /><path d="M42 23h36c3 0 5 2 5 5v40c0 4-3 7-7 7H44c-4 0-7-3-7-7V28c0-3 2-5 5-5z" className="pa-fill" />
      <circle cx="52" cy="50" r="5" className="pa-soft" /><circle cx="66" cy="44" r="4" className="pa-soft" /><circle cx="64" cy="59" r="5" className="pa-soft" /></>);
    case "bottle": return (<>
      <path d="M54 10h12v8H54z" className="pa-soft" /><path d="M56 18h8v6l10 8v36c0 4-3 7-7 7H53c-4 0-7-3-7-7V32l10-8z" className="pa-fill" />
      <rect x="51" y="42" width="18" height="16" rx="4" className="pa-soft" /><path d="M66 10h10" /></>);
    case "brush": return (<>
      <rect x="30" y="26" width="42" height="26" rx="10" className="pa-fill" /><path d="M72 39h22" strokeWidth="7" />
      <path d="M38 52v8M46 52v8M54 52v8M62 52v8" /></>);
    case "pad": return (<>
      <rect x="30" y="20" width="60" height="50" rx="8" className="pa-fill" /><rect x="40" y="30" width="40" height="30" rx="6" className="pa-soft" />
      <path d="M50 45h20" /></>);
    case "ball": return (<>
      <circle cx="60" cy="45" r="25" className="pa-fill" /><path d="M37 37c14 6 32 6 46 0M37 53c14-6 32-6 46 0" className="pa-soft-line" /><path d="M52 21c-5 14-5 34 0 48M68 21c5 14 5 34 0 48" /></>);
    case "mouse": return (<>
      <ellipse cx="58" cy="50" rx="22" ry="15" className="pa-fill" /><circle cx="44" cy="36" r="6" className="pa-soft" />
      <circle cx="42" cy="49" r="1.6" /><path d="M80 52c8 0 12 4 12 10" /></>);
    case "rope": return (<>
      <path d="M30 45c10-10 20 10 30 0s20 10 30 0" strokeWidth="9" className="pa-line-accent" />
      <circle cx="26" cy="45" r="9" className="pa-fill" /><circle cx="94" cy="45" r="9" className="pa-fill" /></>);
    case "wand": return (<>
      <path d="M28 72 74 24" strokeWidth="4" /><path d="M74 24c6 2 10 8 10 14" />
      <path d="M84 38c-6 2-6 10 0 14 6-4 6-12 0-14z" className="pa-fill" /><path d="M80 52c-4 2-4 8 0 10 4-2 4-8 0-10z" className="pa-soft" /></>);
    case "bowl": return (<>
      <path d="M28 44h64c0 15-14 26-32 26S28 59 28 44z" className="pa-fill" /><ellipse cx="60" cy="44" rx="32" ry="6" className="pa-soft" />
      <path d="M50 58a2 2 0 1 0 0-.1M60 60a2 2 0 1 0 0-.1M70 58a2 2 0 1 0 0-.1" /></>);
    case "bed": return (<>
      <ellipse cx="60" cy="55" rx="36" ry="16" className="pa-fill" /><ellipse cx="60" cy="50" rx="24" ry="9" className="pa-soft" />
      <path d="M36 44c4-10 44-10 48 0" /></>);
    case "leash": return (<>
      <path d="M34 26c-8 0-12 6-12 12s4 12 12 12" strokeWidth="5" className="pa-line-accent" />
      <path d="M34 38h18c16 0 16 26 34 26" strokeWidth="4" className="pa-line-accent" /><circle cx="90" cy="64" r="5" className="pa-fill" /></>);
    case "carrier": return (<>
      <rect x="26" y="30" width="68" height="42" rx="12" className="pa-fill" /><path d="M48 30c0-12 24-12 24 0" strokeWidth="4" />
      <rect x="36" y="40" width="22" height="22" rx="6" className="pa-soft" /><path d="M42 40v22M48 40v22M54 40v22" /></>);
    case "scratcher": return (<>
      <path d="M22 66 40 40h40l18 26z" className="pa-fill" /><path d="M36 48h48M32 54h56M28 60h64" className="pa-soft-line" /></>);
    case "hay": return (<>
      <rect x="28" y="40" width="64" height="30" rx="8" className="pa-fill" />
      <path d="M36 40c2-12 6-18 10-22M50 40c0-12 2-20 6-26M64 40c0-12 2-18 8-24M78 40c2-10 6-16 10-18" />
      <path d="M28 55h64" className="pa-soft-line" /></>);
    case "clipper": return (<>
      <path d="M40 30c10-10 30-10 40 0L66 46H54z" className="pa-fill" /><path d="M54 46 40 72M66 46l14 26" strokeWidth="5" />
      <circle cx="60" cy="44" r="3" className="pa-soft" /></>);
  }
}

export default function ProductArt({ kind, tone, size = "card" }: { kind: ArtKind; tone: Tone; size?: "card" | "big" }) {
  return (
    <svg viewBox="0 0 120 90" className={`product-art product-art--${size}`} style={{ "--pa": ACCENT[tone] } as React.CSSProperties}
      fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ellipse cx="60" cy="80" rx="34" ry="4" className="pa-shadow" />
      <Shape kind={kind} />
    </svg>
  );
}
