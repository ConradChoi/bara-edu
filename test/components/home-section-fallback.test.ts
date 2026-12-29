import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { redirect } from 'next/navigation';

// 홈 섹션·푸터는 조회가 실패해도 페이지 전체를 오류 화면으로 바꾸지 않는다(home.md 11.7, QA Major-1, 2026-11-28).
// Next 내부 신호(redirect 등)는 삼키지 않고 다시 던진다(unstable_rethrow).
const q = vi.hoisted(() => ({
  getActiveCategoryTree: vi.fn(),
  getPublicCourses: vi.fn(),
  getApprovedSeatsTaken: vi.fn(),
  getLessonCounts: vi.fn(),
  getLegalDocument: vi.fn(),
}));
vi.mock('@/lib/supabase/queries', () => q);

import CourseSection from '@/components/home/CourseSection';
import QuickLinks from '@/components/home/QuickLinks';
import Footer from '@/components/layout/Footer';

const html = async (el: Promise<React.ReactElement | null>) => {
  const node = await el;
  return node ? renderToStaticMarkup(node) : '';
};

const course = (id: string, categoryId: string | null) => ({
  id, slug: id, title: `강좌${id}`, categoryId, seats: 10, fee: 1000, totalHours: null, recruitStatus: 'open', startDate: null, endDate: null,
});

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  q.getActiveCategoryTree.mockResolvedValue([]);
  q.getPublicCourses.mockResolvedValue([]);
  q.getApprovedSeatsTaken.mockResolvedValue({});
  q.getLessonCounts.mockResolvedValue({});
  q.getLegalDocument.mockResolvedValue(null);
});
afterEach(() => vi.restoreAllMocks());

test('강좌 조회 실패: 섹션 안에서 안내 + 강좌안내 링크, 예외는 밖으로 나가지 않는다', async () => {
  q.getPublicCourses.mockRejectedValue(new Error('api down'));
  const out = await html(CourseSection());
  expect(out).toContain('강좌 목록을 잠시 불러오지 못했어요.');
  expect(out).toContain('href="/courses"');
  expect(out).not.toContain('강좌를 준비하고 있어요');
});

test('정원 조회 실패도 같은 안내', async () => {
  q.getPublicCourses.mockResolvedValue([{ id: 'c1', categoryId: null, seats: 10 }]);
  q.getApprovedSeatsTaken.mockRejectedValue(new Error('api down'));
  expect(await html(CourseSection())).toContain('강좌 목록을 잠시 불러오지 못했어요.');
});

test('강좌 0건은 기존 빈 상태 문구 그대로', async () => {
  expect(await html(CourseSection())).toContain('강좌를 준비하고 있어요');
});

test('분야 조회 실패: 강좌는 그대로 보이고 분야 단추만 빠진다', async () => {
  q.getActiveCategoryTree.mockRejectedValue(new Error('api down'));
  q.getPublicCourses.mockResolvedValue([course('c1', 'k1')]);
  const out = await html(CourseSection());
  expect(out).toContain('강좌c1');
  expect(out).not.toContain('aria-label="강좌 분야"');
});

test('강좌 구역은 앞 5개까지만 보여 준다', async () => {
  q.getPublicCourses.mockResolvedValue([...'1234567'].map((n) => course(n, null)));
  const out = await html(CourseSection());
  expect(out).toContain('강좌5');
  expect(out).not.toContain('강좌6');
});

const cat = (id: string, parentId: string | null = null) => ({ id, name: `분야${id}`, parentId, depth: parentId ? 2 : 1 });

test('바로가기: 강좌가 없어도 최상위 분야 앞 5개', async () => {
  q.getActiveCategoryTree.mockResolvedValue([cat('1'), cat('1a', '1'), ...[...'23456'].map((n) => cat(n))]);
  const out = await html(QuickLinks());
  for (const id of '12345') expect(out).toContain(`href="/courses?category=${id}"`);
  for (const id of ['6', '1a']) expect(out).not.toContain(`href="/courses?category=${id}"`);
  expect(out).toContain('grid-cols-5');
});

test('바로가기: 분야마다 그림이 다르고, 모르는 분야는 책 그림', async () => {
  const icons = async (name: string) => {
    q.getActiveCategoryTree.mockResolvedValue([{ ...cat('1'), name }]);
    return (await html(QuickLinks())).match(/ d="([^"]+)"/g)![1];
  };
  const names = ['자격증', 'IT·디지털', '인재육성', '취미·교양', '종교'];
  const seen = [];
  for (const name of names) seen.push(await icons(name));
  expect(new Set(seen).size).toBe(names.length);
  expect(await icons('새 분야')).toBe(seen[3]);
  expect(seen[3]).toContain('M16 26.67c4-2.67'); // 책
  expect(await icons('개인재무')).toBe(seen[3]);
});

test('바로가기: 분야 3개까지는 모바일 한 줄에 4개, 4개부터 5개', async () => {
  q.getActiveCategoryTree.mockResolvedValue([...'123'].map((n) => cat(n)));
  expect(await html(QuickLinks())).toContain('grid-cols-4');
  q.getActiveCategoryTree.mockResolvedValue([...'1234'].map((n) => cat(n)));
  expect(await html(QuickLinks())).toContain('grid-cols-5');
});

test('바로가기: 분야 조회가 실패하면 나머지 바로가기만', async () => {
  q.getActiveCategoryTree.mockRejectedValue(new Error('api down'));
  const out = await html(QuickLinks());
  expect(out).not.toContain('category=');
  expect(out).toContain('href="/guide#faq"');
  expect(out).toContain('grid-cols-4');
});

test('푸터: 환불정책 조회 실패해도 법정 표시사항은 나오고 환불정책 링크만 빠진다', async () => {
  q.getLegalDocument.mockRejectedValue(new Error('api down'));
  const out = await html(Footer());
  expect(out).toContain('사업자등록번호');
  expect(out).toContain('호스팅서비스 제공 Amazon Web Services, Inc.');
  expect(out).toContain('href="https://www.ftc.go.kr/bizCommPop.do?wrkr_no=8328603446"');
  expect(out).toContain('href="/legal/privacy"');
  expect(out).not.toContain('/legal/refund-policy');
});

test('푸터: 환불정책이 게시돼 있으면 링크 노출', async () => {
  q.getLegalDocument.mockResolvedValue({ slug: 'refund-policy' });
  expect(await html(Footer())).toContain('href="/legal/refund-policy"');
});

test('Next 내부 신호(redirect)는 삼키지 않는다', async () => {
  q.getLegalDocument.mockImplementation(async () => redirect('/x'));
  await expect(Footer()).rejects.toThrow();
  q.getPublicCourses.mockImplementation(async () => redirect('/x'));
  await expect(CourseSection()).rejects.toThrow();
  q.getActiveCategoryTree.mockImplementation(async () => redirect('/x'));
  await expect(QuickLinks()).rejects.toThrow();
});
