import { beforeEach, expect, test, vi } from 'vitest';

// 회원 정보를 바꾸는 관리자 작업은 성공했을 때만, 대상 회원과 함께 접속 기록을 한 줄 남긴다. 사유는 남기지 않는다.
let rows: { user_id: string }[] | null;
let error: { code?: string } | null;
function chain(): Record<string, unknown> {
  const p = Promise.resolve().then(() => ({ data: rows, error }));
  const c: Record<string, unknown> = { then: p.then.bind(p) };
  for (const m of ['from', 'update', 'insert', 'eq', 'select']) c[m] = () => c;
  return c;
}
vi.mock('@/lib/supabase/require-admin', () => ({
  requireAdminClient: async () => ({ from: () => chain(), auth: { getUser: async () => ({ data: { user: { id: 'admin' } } }) } }),
}));
vi.mock('@/lib/db/enrollment', () => ({ approveEnrollmentApi: vi.fn() }));
const log = vi.fn();
vi.mock('@/lib/supabase/admin-queries', () => ({ logAdminAccess: async (_s: unknown, ...a: unknown[]) => log(...a) }));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));

import { approveAssignment, rejectAssignment } from '@/app/actions/admin-assignments';
import { issueCertificate, manualIssueCertificate, reissueCertificate, resetExamAttempts } from '@/app/actions/admin-certificates';
import { rejectEnrollment, unapproveEnrollment } from '@/app/actions/admin-enrollments';

const form = (v: Record<string, string> = {}) => {
  const fd = new FormData();
  for (const [k, x] of Object.entries({ reason: '비밀 사유', note: '비밀 사유', userId: 'u1', courseId: 'c1', ...v })) fd.set(k, x);
  return fd;
};
const CASES: [string, () => Promise<void>, string][] = [
  ['신청 반려', () => rejectEnrollment('x1', form()), '수강 신청 반려 x1'],
  ['승인 취소', () => unapproveEnrollment('x1', form()), '수강 신청 승인 취소 x1'],
  ['과제 승인', () => approveAssignment('x1'), '과제 승인 x1'],
  ['과제 반려', () => rejectAssignment('x1', form()), '과제 반려 x1'],
  ['응시 초기화', () => resetExamAttempts('u1', 'c1', form()), '시험 응시 횟수 초기화 강좌=c1'],
  ['수료증 발급', () => issueCertificate('u1', 'c1'), '수료증 발급 강좌=c1'],
  ['수료증 재발급', () => reissueCertificate('x1'), '수료증 재발급 x1'],
  ['수료증 직접 발급', () => manualIssueCertificate(form()), '수료증 직접 발급 강좌=c1'],
];
const go = (f: () => Promise<void>) => f().then(() => '', (e: Error) => e.message);

beforeEach(() => {
  log.mockReset();
  rows = [{ user_id: 'u1' }];
  error = null;
});

test.each(CASES)('%s: 성공하면 대상 회원과 함께 한 줄', async (_n, run, detail) => {
  expect(await go(run)).toContain('success=');
  expect(log.mock.calls).toEqual([['u1', '수정', detail]]);
});

test.each(CASES)('%s: 실패하면 남기지 않는다', async (_n, run) => {
  error = { code: 'x' };
  expect(await go(run)).toContain('error=');
  expect(log).not.toHaveBeenCalled();
});
