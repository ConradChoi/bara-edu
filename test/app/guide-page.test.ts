import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// 이용 안내 화면과, 홈과 함께 쓰는 문구(docs/02-design/features/bara-edu-lms.renewal-3-home-guide.md)
const q = vi.hoisted(() => ({ getLegalDocument: vi.fn() }));
vi.mock('@/lib/supabase/queries', () => q);

import GuidePage from '@/app/(public)/guide/page';
import HelpSection from '@/components/home/HelpSection';
import HomeHero from '@/components/home/HomeHero';
import { FAQ, HOME_FAQ } from '@/data/guide';
import { phoneHref } from '@/data/site-config';

const guide = async () => renderToStaticMarkup(await GuidePage());

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  q.getLegalDocument.mockResolvedValue({ slug: 'refund-policy' });
});
afterEach(() => vi.restoreAllMocks());

test('바로 이동 단추마다 갈 구역이 있다', async () => {
  const out = await guide();
  for (const id of ['apply', 'faq', 'refund', 'contact']) {
    expect(out).toContain(`href="#${id}"`);
    expect(out).toContain(`<section id="${id}"`);
  }
  expect(out).toContain(`href="${phoneHref}"`);
  for (const f of FAQ) expect(out).toContain(f.question);
});

test('환불정책: 게시돼 있을 때만 버튼이 있고, 조회가 실패해도 화면은 뜬다', async () => {
  expect(await guide()).toContain('href="/legal/refund-policy"');
  q.getLegalDocument.mockRejectedValue(new Error('api down'));
  const out = await guide();
  expect(out).not.toContain('/legal/refund-policy');
  expect(out).toContain('고객센터로 환불을 신청해요.');
});

test('홈의 질문은 이용 안내에도 모두 있다', () => {
  for (const f of HOME_FAQ) expect(FAQ).toContain(f);
  const out = renderToStaticMarkup(HelpSection());
  expect(out).toContain('href="/guide#faq"');
  expect(out.split('<details').length - 1).toBe(HOME_FAQ.length);
});

test('첫 화면: 로그인 여부에 따라 안내가 바뀐다', () => {
  const visitor = renderToStaticMarkup(HomeHero({ isLoggedIn: false, banners: [] }));
  expect(visitor).toContain('href="/sign-in"');
  expect(visitor).toContain('href="/sign-up"');
  const member = renderToStaticMarkup(HomeHero({ isLoggedIn: true, banners: [] }));
  expect(member).toContain('href="/my"');
  expect(member).not.toContain('href="/sign-in"');
});
