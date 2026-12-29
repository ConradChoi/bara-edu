import { beforeEach, expect, test, vi } from 'vitest';

const apiFetch = vi.fn();
vi.mock('@/lib/db/api', () => ({ apiFetch: (p: string, i: unknown) => apiFetch(p, i) }));
vi.mock('@/lib/db/session-cookie', () => ({ readSession: async () => 'tok' }));

import { getMyCourses, getSeatsTakenApi } from '@/lib/db/courses';

beforeEach(() => apiFetch.mockReset());

test('정원: 강좌별 인원수로 바꿔 돌려주고, 실패하면 던진다', async () => {
  apiFetch.mockResolvedValueOnce({ ok: true, data: { data: [{ courseId: 'c1', taken: 2 }] } });
  expect(await getSeatsTakenApi(['c1', 'c2'])).toEqual({ c1: 2 });
  expect(apiFetch).toHaveBeenCalledWith('/v1/op/courses.seatsTaken', { method: 'POST', body: { params: { courseIds: ['c1', 'c2'] } } });
  apiFetch.mockResolvedValueOnce({ ok: false, status: 404, error: {} });
  await expect(getSeatsTakenApi(['c1'])).rejects.toThrow();
});

test('내 강좌: 로그인 세션을 실어 부르고, 실패하면 던진다', async () => {
  const c = { id: 'c1', slug: 's1', title: '강좌', fee: 1 };
  apiFetch.mockResolvedValueOnce({ ok: true, data: { data: [c] } });
  expect(await getMyCourses()).toEqual([c]);
  expect(apiFetch).toHaveBeenCalledWith('/v1/op/courses.mine', { method: 'POST', session: 'tok', body: { params: {} } });
  apiFetch.mockResolvedValueOnce({ ok: false, status: 503, error: {} });
  await expect(getMyCourses()).rejects.toThrow();
});
