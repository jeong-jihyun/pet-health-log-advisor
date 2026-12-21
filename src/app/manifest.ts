import type { MetadataRoute } from "next";

// 홈 화면에 추가(아이폰 웹 푸시는 홈 화면 앱에서만 동작)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PAWNOTE Care", short_name: "PAWNOTE", start_url: "/", display: "standalone",
    background_color: "#F8F9F7", theme_color: "#F8F9F7", lang: "ko",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
