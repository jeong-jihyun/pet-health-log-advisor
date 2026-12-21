import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { SessionProvider } from "@/lib/session";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_URL || "https://pawnote-care.vercel.app"),
  icons: { icon: "/icon.png", apple: "/icon.png" },
  title: "PAWNOTE Care — 반려동물 건강 기록",
  description: "반려동물 프로필, 건강 기록, 병원·그루밍 일정을 한곳에서 관리하는 보호자용 서비스",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F8F9F7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <SessionProvider><AppShell>{children}</AppShell></SessionProvider>
      </body>
    </html>
  );
}
