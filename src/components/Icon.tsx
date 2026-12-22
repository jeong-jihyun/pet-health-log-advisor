// 선 아이콘(SVG). 이모지는 쓰지 않습니다.
const PATHS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  heart: "M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9z",
  bag: "M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  paw: "M8 9.5a1.8 2.2 0 1 0 0-.1zM16 9.5a1.8 2.2 0 1 0 0-.1zM5 13.5a1.6 2 0 1 0 0-.1zM19 13.5a1.6 2 0 1 0 0-.1zM12 13c-3 0-5 3.5-5 5.2 0 1.5 1.5 1.8 2.6 1.4 1-.4 1.6-.6 2.4-.6s1.4.2 2.4.6c1.1.4 2.6.1 2.6-1.4 0-1.7-2-5.2-5-5.2z",
  stetho: "M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4 4 0 0 0 8 0v-2M18 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  scissors: "M6 7a2.5 2.5 0 1 0 0-.1zM6 17a2.5 2.5 0 1 0 0-.1zM8.2 8.2 20 18M8.2 15.8 20 6",
  note: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
  syringe: "M18 3l3 3M16 5l3 3M17.5 6.5 8 16l-3 1 1-3 9.5-9.5M11 10l3 3M4 20l2-2",
  scale: "M5 7h14l-2 13H7zM9 11a3 3 0 0 1 6 0",
  chevron: "M9 6l6 6-6 6",
  back: "M15 6l-6 6 6 6",
  plus: "M12 5v14M5 12h14",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  shield: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.5",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5",
  bowl: "M3 11h18a9 9 0 0 1-18 0zM8 7c0-1 1-1 1-2M12 7c0-1 1-1 1-2M16 7c0-1 1-1 1-2",
  activity: "M3 12h4l3-7 4 14 3-7h4",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5a1.5 1.5 0 1 0 0-.1z",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  share: "M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1",
  alert: "M12 3 2 20h20zM12 10v4M12 17v.5",
};

export default function Icon({ name, size = 20, className }: { name: keyof typeof PATHS | string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={PATHS[name] ?? PATHS.paw} />
    </svg>
  );
}
