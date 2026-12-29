import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// 리뉴얼 머리글: 분야 노출, 로그인 여부별 메뉴, 조회 실패 때의 동작.
const q = vi.hoisted(() => ({ getActiveCategoryTree: vi.fn() }));
vi.mock('@/lib/supabase/queries', () => q);
vi.mock('@/app/actions/auth', () => ({ logout: () => {} }));

import AppHeader from '@/components/layout/AppHeader';

const cat = (id: string, depth = 1) => ({ id, name: `분야${id}`, depth, isActive: true });
const html = async (kind: 'public' | 'user') => renderToStaticMarkup(await AppHeader({ kind }));
const count = (s: string, part: string) => s.split(part).length - 1;

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  q.getActiveCategoryTree.mockResolvedValue([]);
});
afterEach(() => vi.restoreAllMocks());

test('비로그인: 로그인·회원가입이 있고 로그아웃은 없다', async () => {
  const out = await html('public');
  expect(out).toContain('href="/sign-in"');
  expect(out).toContain('href="/sign-up"');
  expect(out).not.toContain('로그아웃');
});

test('로그인: 로그아웃이 있고 로그인·회원가입은 없다', async () => {
  const out = await html('user');
  expect(out).toContain('로그아웃');
  expect(out).toContain('href="/my"');
  // 약관·동의 문구가 부르는 이름과 새 이름이 모두 보인다
  expect(out).toContain('마이페이지');
  expect(out).toContain('내 강의실');
  expect(out).not.toContain('href="/sign-in"');
  expect(out).not.toContain('href="/sign-up"');
});

test('분야: 1단계만, 주 메뉴에는 앞 5개까지, 펼침 메뉴(PC·모바일)에는 전부', async () => {
  q.getActiveCategoryTree.mockResolvedValue([...'123456'].map((n) => cat(n)).concat(cat('하위', 2)));
  const out = await html('public');
  expect(count(out, 'href="/courses?category=5"')).toBe(3);
  expect(count(out, 'href="/courses?category=6"')).toBe(2);
  expect(out).not.toContain('분야하위');
});

test('분야 조회 실패: 머리글은 그대로 뜬다', async () => {
  q.getActiveCategoryTree.mockRejectedValue(new Error('api down'));
  const out = await html('public');
  expect(out).toContain('바라 평생교육원');
  expect(out).toContain('href="/courses"');
  expect(out).toContain('무료 자가진단');
});

test('이용 안내와 고객센터 링크가 이용 안내 화면으로 간다', async () => {
  for (const kind of ['public', 'user'] as const) {
    const out = await html(kind);
    expect(count(out, 'href="/guide"')).toBe(2);
    expect(out).toContain('href="/guide#contact"');
  }
});

test('PC의 「내 강의실」은 주 메뉴 줄의 맨 끝에 있다', async () => {
  for (const kind of ['public', 'user'] as const) {
    const out = await html(kind);
    // 로고 줄의 아이콘은 모바일에서만 보인다(PC에 두 번 나오지 않게)
    expect(out).toMatch(/<div class="[^"]*lg:hidden[^"]*"><a [^>]*aria-label="내 강의실"/);
    const nav = out.split('aria-label="주 메뉴"')[1];
    expect(nav).toMatch(/href="\/my"[^>]*>(?:(?!<a ).)*내 강의실<\/a><\/nav>/);
  }
});
