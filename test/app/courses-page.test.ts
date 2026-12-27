import { beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

const q = vi.hoisted(() => ({
  getActiveCategoryTree: vi.fn(),
  getApprovedSeatsTaken: vi.fn(),
  getLessonCounts: vi.fn(),
  getPublicCourses: vi.fn(),
}));
vi.mock('@/lib/supabase/queries', () => q);

import CoursesPage from '@/app/(public)/courses/page';

const cat = (id: string, parentId: string | null) => ({ id, name: `분야-${id}`, parentId, depth: parentId ? 2 : 1, order: 0, isActive: true, isCertification: false });
const course = (id: string, recruitStatus: string) => ({
  id, slug: id, title: `강좌-${id}`, categoryId: 'a', fee: 1000, seats: 10, totalHours: 5, governmentSupport: false,
  recruitStatus, nextRecruitNote: null, startDate: null, endDate: null, status: 'active',
});

const render = async (search: Record<string, string | string[]>) =>
  renderToStaticMarkup(await CoursesPage({ searchParams: Promise.resolve(search) }));

beforeEach(() => {
  q.getActiveCategoryTree.mockResolvedValue([cat('a', null), cat('b', null), cat('a1', 'a')]);
  q.getPublicCourses.mockReset().mockResolvedValue([course('x', 'open'), course('y', 'closed')]);
  q.getApprovedSeatsTaken.mockResolvedValue({});
  q.getLessonCounts.mockResolvedValue({ x: 9 });
});

test('모집 상태로 거르고, 분야 단추와 메뉴는 서로의 선택을 유지한다', async () => {
  const html = await render({ category: 'a', recruit: 'open' });
  expect(html).toContain('강좌-x');
  expect(html).not.toContain('강좌-y');
  expect(html).toContain('href="/courses?category=b&amp;recruit=open"');
  expect(html).toContain('href="/courses?category=a&amp;recruit=closed"');
  expect(html).toContain('9강 · 5시간 · 정원 10명');
});

test('없는 분야·모집 상태는 전체로 본다', async () => {
  const searches: Record<string, string | string[]>[] = [{ category: 'abc' }, { category: ['a', 'b'] }, { recruit: 'zzz' }];
  for (const s of searches) {
    const html = await render(s);
    expect(q.getPublicCourses).toHaveBeenLastCalledWith(undefined);
    expect(html).toContain('강좌-x');
    expect(html).toContain('강좌-y');
  }
});

test('하위 분야로 들어오면 최상위 분야 단추가 선택된다', async () => {
  const html = await render({ category: 'a1' });
  expect(q.getPublicCourses).toHaveBeenLastCalledWith('a1');
  expect(html).toMatch(/href="\/courses\?category=a" aria-current="true"|aria-current="true"[^>]*href="\/courses\?category=a"/);
});

test('조건에 맞는 강좌가 없으면 전체로 돌아가는 길을 준다', async () => {
  const html = await render({ recruit: 'preparing' });
  expect(html).toContain('조건에 맞는 강좌가 없어요');
  expect(html).toContain('전체 강좌 보기');
});

test('하위 분야 강좌의 그림 자리에는 최상위 분야 이름을 쓴다', async () => {
  q.getPublicCourses.mockResolvedValue([{ ...course('x', 'open'), categoryId: 'a1' }]);
  const html = await render({});
  expect(html).toMatch(/line-clamp-2[^>]*>분야-a</);
  expect(html).toContain('>분야-a1</span>');
});
