import type { Metadata } from "next";
import { siteConfig } from "@/data/site-config";
import { baseOpenGraph } from "@/lib/seo/open-graph";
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
  // 공통값만. 홈·강좌 상세는 각 페이지가 제목·설명·주소를 덧붙인다(lib/seo/open-graph.ts).
  openGraph: baseOpenGraph,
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
