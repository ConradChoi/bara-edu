import type { Metadata } from "next";
import { siteConfig } from "@/data/site-config";
import "./fonts/pretendard/pretendardvariable-dynamic-subset.css";
import "./globals.css";

// og:image는 app/opengraph-image.png(+ .alt.txt) 파일 규칙으로 붙는다(H-M9, 2026-11-29).
// 원본: scripts/og-image/og-image.html, 스펙: docs/02-design/features/bara-edu-lms.og-image.md
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: siteConfig.name,
  description: siteConfig.description,
  keywords: ["평생교육", "자격증", "직업교육", "외국어", "취미", "바라평생교육원"],
  icons: {
    icon: "/images/ylia.png",
    apple: "/images/ylia.png",
  },
  openGraph: {
    title: siteConfig.name,
    description: "배움으로 새로운 나를 창조합니다",
    url: siteConfig.url,
    siteName: siteConfig.name,
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body
        style={{
          fontFamily:
            "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
          margin: 0,
          padding: 0,
        }}
      >
        {children}
      </body>
    </html>
  );
}
