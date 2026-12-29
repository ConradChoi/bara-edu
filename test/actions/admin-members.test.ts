import { beforeEach, expect, test, vi } from 'vitest';

const ADMIN = '22222222-2222-4222-8222-222222222222';
const MEMBER = '33333333-3333-4333-8333-333333333333';
type Init = { method?: string; body?: Record<string, unknown>; session?: string | null };
type Res = { ok: true; data: unknown } | { ok: false; status: number; error: { code: string; message: string } };

const calls: { path: string; init: Init }[] = [];
const overrides = new Map<string, Res>();
const ok = (data: unknown): Res => ({ ok: true, data });
const day = 24 * 60 * 60 * 1000;

const apiFetch = vi.fn(async (path: string, init: Init): Promise<Res> => {
  calls.push({ path, init });
  const o = overrides.get(path);
  if (o) return o;
  if (path === '/v1/auth/session') return ok({ user: { id: ADMIN, email: 'admin@bara-edu.kr', emailConfirmedAt: null }, profile: null });
  if (path === '/v1/query') {
    const { table, select } = init.body as { table: string; select: string };
    if (table === 'profiles' && select === 'role') return ok({ data: { role: 'admin' } });
    if (table === 'profiles' && select === 'email') return ok({ data: { email: 'm@b.kr' } });
    if (table === 'profiles') {
      return ok({
        data: [
          { id: 'a', created_at: new Date(Date.now() - 10 * day).toISOString() },
          { id: 'b', created_at: new Date().toISOString() },
          { id: 'c', created_at: new Date(Date.now() - 10 * day).toISOString() },
          { id: 'missing', created_at: new Date(Date.now() - 10 * day).toISOString() },
        ],
      });
    }
    return ok({ data: null });
  }
  return ok({ ok: true, mailSent: true });
});
vi.mock('@/lib/db/api', () => ({ apiFetch: (path: string, init: Init) => apiFetch(path, init) }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => ({ value: 'admin-tok' }), set: vi.fn(), delete: vi.fn() }),
  headers: async () => ({ get: (k: string) => (k === 'host' ? 'bara-edu.kr' : null) }),
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));

import { confirmMemberEmail, deleteMember, sendPasswordResetEmail, setMemberHidden } from '@/app/actions/admin-members';
import { getUnconfirmedMemberStats } from '@/lib/supabase/admin-queries';

const run = (p: Promise<unknown>) => p.then(() => 'no redirect', (e: Error) => e.message);
const to = (path: string) => calls.filter((c) => c.path === path);

beforeEach(() => {
  calls.length = 0;
  overrides.clear();
});

test('인증 완료 처리: confirm-email 경로를 관리자 세션으로 부른다', async () => {
  expect(await run(confirmMemberEmail(MEMBER))).toBe(`REDIRECT:/admin/members/${MEMBER}?success=email-confirmed`);
  expect(to(`/v1/admin/users/${MEMBER}/confirm-email`)[0].init).toMatchObject({ method: 'POST', session: 'admin-tok' });
});

test('인증 완료 처리 실패 → 기존 실패 문구', async () => {
  overrides.set(`/v1/admin/users/${MEMBER}/confirm-email`, { ok: false, status: 404, error: { code: 'not_found', message: 'x' } });
  expect(await run(confirmMemberEmail(MEMBER))).toBe(`REDIRECT:/admin/members/${MEMBER}?error=failed`);
});

test('인증 완료 처리: API 409 password_not_set → 전용 안내(?error=password_not_set), 일반 실패와 구분', async () => {
  overrides.set(`/v1/admin/users/${MEMBER}/confirm-email`, { ok: false, status: 409, error: { code: 'conflict', message: 'password_not_set' } });
  expect(await run(confirmMemberEmail(MEMBER))).toBe(`REDIRECT:/admin/members/${MEMBER}?error=password_not_set`);
  overrides.set(`/v1/admin/users/${MEMBER}/confirm-email`, { ok: false, status: 409, error: { code: 'conflict', message: 'other' } });
  expect(await run(confirmMemberEmail(MEMBER))).toBe(`REDIRECT:/admin/members/${MEMBER}?error=failed`);
});

test('재설정 메일: send-reset에 요청 origin을 보낸다', async () => {
  expect(await run(sendPasswordResetEmail(MEMBER))).toBe(`REDIRECT:/admin/members/${MEMBER}?success=reset-email-sent`);
  expect(to(`/v1/admin/users/${MEMBER}/send-reset`)[0].init).toMatchObject({
    method: 'POST',
    session: 'admin-tok',
    body: { origin: 'https://bara-edu.kr' },
  });
});

test('재설정 메일: mailSent:false 또는 실패 응답 → 기존 실패 문구', async () => {
  overrides.set(`/v1/admin/users/${MEMBER}/send-reset`, ok({ ok: true, mailSent: false }));
  expect(await run(sendPasswordResetEmail(MEMBER))).toBe(`REDIRECT:/admin/members/${MEMBER}?error=failed`);
  overrides.set(`/v1/admin/users/${MEMBER}/send-reset`, { ok: false, status: 500, error: { code: 'internal', message: 'x' } });
  expect(await run(sendPasswordResetEmail(MEMBER))).toBe(`REDIRECT:/admin/members/${MEMBER}?error=failed`);
});

test('인증 상태: confirmations 실패 시 캐시하지 않고, 성공 시 한 번 호출로 집계한 뒤 캐시한다', async () => {
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  overrides.set('/v1/admin/users/confirmations', { ok: false, status: 500, error: { code: 'internal', message: 'x' } });
  expect(await getUnconfirmedMemberStats()).toEqual({ total: 0, staleOver7Days: 0 });
  err.mockRestore();

  overrides.set(
    '/v1/admin/users/confirmations',
    ok({
      items: [
        { id: 'a', emailConfirmedAt: null },
        { id: 'b', emailConfirmedAt: null },
        { id: 'c', emailConfirmedAt: '2026-11-01T00:00:00.000Z' },
      ],
    }),
  );
  expect(await getUnconfirmedMemberStats()).toEqual({ total: 2, staleOver7Days: 1 });
  expect(await getUnconfirmedMemberStats()).toEqual({ total: 2, staleOver7Days: 1 });
  const confirmations = to('/v1/admin/users/confirmations');
  expect(confirmations).toHaveLength(2);
  expect(confirmations[1].init).toMatchObject({ method: 'GET', session: 'admin-tok' });
});

// ---- 숨기기·삭제 ----
const VIEW = { q: '홍 길동', status: 'active' } as const;
const BACK = `/admin/members?q=${encodeURIComponent('홍 길동').replace('%20', '+')}&status=active`;

test('숨기기: API를 부르고 보던 검색 조건으로 돌아간다', async () => {
  expect(await run(setMemberHidden(MEMBER, true, VIEW))).toBe(`REDIRECT:${BACK}&done=hidden`);
  expect(to(`/v1/admin/users/${MEMBER}/hidden`)[0].init).toMatchObject({ method: 'POST', session: 'admin-tok', body: { hidden: true } });
  overrides.set(`/v1/admin/users/${MEMBER}/hidden`, { ok: false, status: 409, error: { code: 'conflict', message: 'target_is_admin' } });
  expect(await run(setMemberHidden(MEMBER, false, { q: '', status: 'hidden' }))).toBe('REDIRECT:/admin/members?status=hidden&error=target_is_admin');
});

test('삭제: 사유가 없으면 API를 부르지 않고, 성공하면 목록으로 돌아간다', async () => {
  const path = `/v1/admin/users/${MEMBER}/delete`;
  expect(await deleteMember(MEMBER, VIEW, { reason: '', memo: '', identityChecked: false })).toEqual({ error: '삭제 사유를 골라 주세요.' });
  expect(to(path)).toHaveLength(0);
  expect(await run(deleteMember(MEMBER, VIEW, { reason: 'spam', memo: '  ', identityChecked: false }))).toBe(`REDIRECT:${BACK}&done=deleted`);
  expect(to(path)[0].init).toMatchObject({ method: 'POST', session: 'admin-tok', body: { reason: 'spam', memo: null, identityChecked: false } });
});

test.each([
  [409, 'conflict', 'has_history', /회원 탈퇴를 안내/],
  [503, 'unavailable', 'photo_failed', /사진을 지우지 못해/],
  [400, 'validation', 'memo_has_pii', /전화번호·이메일/],
  [404, 'not_found', 'x', /이미 삭제된/],
  [500, 'internal', 'x', /처리하지 못했어요/],
])('삭제 실패 %s %s → 이유를 값으로 돌려준다', async (status, code, message, text) => {
  overrides.set(`/v1/admin/users/${MEMBER}/delete`, { ok: false, status, error: { code, message } });
  expect((await deleteMember(MEMBER, VIEW, { reason: 'spam', memo: '', identityChecked: false })).error).toMatch(text);
});
