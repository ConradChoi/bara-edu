import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { siteConfig } from '@/data/site-config';
import { organizationJsonLd, serializeJsonLd } from '@/lib/seo/organization-jsonld';

// H-M9 + 개인정보 점검(2026-11-29): 값은 siteConfig(푸터와 같은 출처)에서만, 개인 연락처·대표자명은 넣지 않는다.
test('JSON-LD 값은 siteConfig와 같다', () => {
  const ld = organizationJsonLd();
  expect(ld['@type']).toBe('EducationalOrganization');
  expect(ld.name).toBe(siteConfig.name);
  expect(ld.url).toBe(siteConfig.url);
  expect(ld.description).toBe(siteConfig.description);
  expect(ld.email).toBe(siteConfig.email);
  expect(ld.address.streetAddress).toBe(siteConfig.address);
  expect(ld.parentOrganization.name).toBe(siteConfig.operator);
});

test('대표 휴대폰·대표자명·사업자번호·로고·빈 값은 나가지 않는다', () => {
  const out = serializeJsonLd(organizationJsonLd());
  expect(out).not.toContain(siteConfig.phone);
  expect(out).not.toContain(siteConfig.representative);
  expect(out).not.toContain(siteConfig.businessRegistrationNumber);
  for (const key of ['telephone', 'founder', 'taxID', 'logo', 'sameAs', 'null', 'undefined']) {
    expect(out).not.toContain(key);
  }
});

test("직렬화는 '<'를 이스케이프해 script 탈출을 막는다", () => {
  const out = serializeJsonLd({ x: '</script><script>alert(1)</script>' });
  expect(out).not.toContain('<');
  expect(JSON.parse(out).x).toBe('</script><script>alert(1)</script>');
});

test('og 이미지: 1200x630 PNG, 300KB 이하, 대체 텍스트 있음', () => {
  const png = readFileSync(join(process.cwd(), 'app/opengraph-image.png'));
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect(png.readUInt32BE(16)).toBe(1200);
  expect(png.readUInt32BE(20)).toBe(630);
  expect(statSync(join(process.cwd(), 'app/opengraph-image.png')).size).toBeLessThan(300 * 1024);
  expect(readFileSync(join(process.cwd(), 'app/opengraph-image.alt.txt'), 'utf8').trim()).toBe(
    '바라 평생교육원 — 배움으로 새로운 나를 창조합니다',
  );
});

test('공유 카드 설명: 줄바꿈을 한 칸으로, 100자 넘으면 …로 자른다', async () => {
  const { shareDescription } = await import('@/lib/seo/open-graph');
  expect(shareDescription('첫 줄\n\n둘째   줄')).toBe('첫 줄 둘째 줄');
  const long = shareDescription('가'.repeat(150));
  expect(long).toHaveLength(100);
  expect(long.endsWith('…')).toBe(true);
  expect(shareDescription('가'.repeat(100))).toBe('가'.repeat(100));
});

// 범위: app 아래 .ts/.tsx(루트 layout 제외, 중첩 layout 포함). lib 헬퍼가 openGraph를 돌려주는 경우는 못 잡으니 그런 헬퍼를 만들지 말 것.
test('하위 페이지는 openGraph를 정의하지 않는다(정의하면 공통 og 이미지가 빠짐)', async () => {
  const appDir = join(process.cwd(), 'app');
  const files = (readdirSync(appDir, { recursive: true }) as string[])
    .filter((f) => /\.tsx?$/.test(f) && f !== 'layout.tsx');
  expect(files.length).toBeGreaterThan(10);
  const offenders = files.filter((f) => /['"]?openGraph['"]?\s*:/.test(readFileSync(join(appDir, f), 'utf8')));
  expect(offenders).toEqual([]);
});
