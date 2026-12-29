import { beforeEach, expect, test, vi } from 'vitest';

// 공개가 끝난 강좌는 조회 결과의 courses가 null이다(RLS). 이름·금액은 본인 강좌 정보에서 채운다.
let rows: Record<string, unknown>[] = [];
const query = { select: () => query, eq: () => query, order: async () => ({ data: rows, error: null }) };
vi.mock('@/lib/db/server', () => ({ createClient: async () => ({ from: () => query }) }));
const getMyCourses = vi.fn(async () => [{ id: 'c2', slug: 's2', title: '닫힌 강좌', fee: 480000 }]);
const getSeatsTakenApi = vi.fn(async (_ids: string[]) => ({ c1: 3 }));
vi.mock('@/lib/db/courses', () => ({ getMyCourses: () => getMyCourses(), getSeatsTakenApi: (ids: string[]) => getSeatsTakenApi(ids) }));

import { getMyCertificatesWithCourse } from '@/lib/supabase/classroom-queries';
import { getApprovedSeatsTaken, getMyEnrollments } from '@/lib/supabase/queries';

const base = { status: 'pending', payment_due_at: '2099-01-01T00:00:00Z', created_at: '2026-12-29T00:00:00Z', rejection_reason: null };
const open = { id: 'e1', course_id: 'c1', courses: { title: '열린 강좌', slug: 's1', fee: 1000 }, ...base };
beforeEach(() => {
  getMyCourses.mockClear();
  getSeatsTakenApi.mockClear();
});

test('신청 내역: 닫힌 강좌도 이름·금액이 나오고, 공개 여부를 함께 알린다', async () => {
  rows = [open, { id: 'e2', course_id: 'c2', courses: null, ...base }];
  const [a, b] = await getMyEnrollments('u1');
  expect(a).toMatchObject({ courseTitle: '열린 강좌', fee: 1000, coursePublic: true });
  expect(b).toMatchObject({ courseTitle: '닫힌 강좌', courseSlug: 's2', fee: 480000, coursePublic: false });
});

test('모두 열린 강좌면 추가 조회를 하지 않는다', async () => {
  rows = [open];
  await getMyEnrollments('u1');
  expect(getMyCourses).not.toHaveBeenCalled();
});

test('수료증: 닫힌 강좌 이름도 나온다', async () => {
  rows = [{ id: 't1', course_id: 'c2', issued_at: '2026-12-29T00:00:00Z', file_url: null, courses: null }];
  expect((await getMyCertificatesWithCourse('u1'))[0].courseTitle).toBe('닫힌 강좌');
});

test('정원: API가 센 인원수를 쓰고, 강좌가 없으면 부르지 않는다', async () => {
  expect(await getApprovedSeatsTaken(['c1'])).toEqual({ c1: 3 });
  expect(await getApprovedSeatsTaken([])).toEqual({});
  expect(getSeatsTakenApi).toHaveBeenCalledTimes(1);
});

test('덧붙이는 조회가 실패해도 화면은 열린다: 이름은 대체 문구, 정원은 빈 값', async () => {
  rows = [{ id: 'e2', course_id: 'c2', courses: null, ...base }];
  getMyCourses.mockRejectedValueOnce(new Error('api down'));
  expect((await getMyEnrollments('u1'))[0]).toMatchObject({ courseTitle: '(알 수 없음)', courseSlug: '', coursePublic: false });
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  getSeatsTakenApi.mockRejectedValueOnce(new Error('api down'));
  expect(await getApprovedSeatsTaken(['c1'])).toEqual({});
  log.mockRestore();
});
