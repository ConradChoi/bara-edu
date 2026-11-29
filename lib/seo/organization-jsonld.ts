import { siteConfig } from '@/data/site-config';

// 홈 전용 기관 정보(schema.org) — H-M9, 개인정보 점검(2026-11-29) 반영.
// - 값은 siteConfig에서만 읽는다(푸터 법정 표시사항과 어긋나지 않게).
// - 넣지 않는 것: telephone(대표 휴대폰, 기계 수집·재게시 범위 확대), founder/대표자명,
//   logo(지금 마크는 운영사 일리아 것), sameAs(SNS 없음).
// - 사업자 주체는 바라가 아니라 운영사 일리아이므로 parentOrganization에 둔다.
export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    email: siteConfig.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: siteConfig.address,
      addressCountry: 'KR',
    },
    parentOrganization: {
      '@type': 'Organization',
      name: siteConfig.operator,
    },
  };
}

// <script> 안에 넣을 문자열. '<'를 이스케이프해 </script> 탈출을 막는다(Next JSON-LD 가이드).
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
