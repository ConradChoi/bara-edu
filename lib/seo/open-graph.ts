import type { Metadata } from 'next';
import { siteConfig } from '@/data/site-config';

// 공유 카드(og) 공통값 — 루트 레이아웃에서만 쓴다(QA M1, 2026-11-29).
// - og:title·og:description은 넣지 않는다: Next가 각 페이지의 title·description으로 채운다.
// - og:url은 넣지 않는다: 두면 모든 페이지 공유 카드가 홈 주소로 묶인다. 없으면 공유한 주소가 쓰인다.
// - 하위 페이지에서 openGraph를 정의하지 말 것: 통째로 교체돼 app/opengraph-image.png 이미지가 빠진다
//   (next/dist/lib/metadata/resolve-metadata.js mergeStaticMetadata — 파일 이미지는 파일이 있는 세그먼트에서만 붙음).
export const baseOpenGraph = {
  siteName: siteConfig.name,
  locale: 'ko_KR',
  type: 'website',
} satisfies NonNullable<Metadata['openGraph']>;

// 공유 카드 설명용: 줄바꿈·연속 공백을 한 칸으로, 최대 max자(넘치면 …).
export function shareDescription(text: string, max = 100): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
}
