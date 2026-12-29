import { beforeEach, expect, test, vi } from 'vitest';

const insert = vi.fn(async (_row: Record<string, unknown>) => ({ error: null as { message: string } | null }));
vi.mock('@/lib/db/server', () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'admin' } } }) }, from: () => ({ insert }) }) }));
vi.mock('next/headers', () => ({ headers: async () => ({ get: () => null }), cookies: async () => ({ get: () => undefined }) }));

import { logAdminListView } from '@/lib/supabase/admin-queries';

beforeEach(() => insert.mockClear());
const detail = () => insert.mock.calls[0][0].detail;

test('화면·인원·상태·대상을 남기고 같은 회원은 한 번만 센다', async () => {
  await logAdminListView('수강 신청 목록', ['a', 'b', 'a'], { status: 'pending' });
  expect(insert.mock.calls[0][0]).toMatchObject({ admin_id: 'admin', target_user_id: null, action: '조회', detail: '수강 신청 목록 2명 / 상태=pending / 대상=a,b' });
});

test('200명까지는 회원 id를, 넘으면 인원수와 조건만 남긴다', async () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => `u${i}`);
  await logAdminListView('회원 목록', many(200), { status: 'all', searched: true });
  expect(detail()).toBe(`회원 목록 200명 / 검색 / 대상=${many(200).join(',')}`);
  insert.mockClear();
  await logAdminListView('회원 목록', many(201), { searched: true });
  expect(detail()).toBe('회원 목록 201명 / 검색');
});

test('보인 회원이 없으면 남기지 않고, 기록에 실패해도 화면을 막지 않는다', async () => {
  await logAdminListView('회원 목록', []);
  expect(insert).not.toHaveBeenCalled();
  insert.mockResolvedValueOnce({ error: { message: 'x' } });
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  await expect(logAdminListView('회원 목록', ['a'])).resolves.toBeUndefined();
  err.mockRestore();
});
