import { expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

vi.mock('@/lib/supabase/queries', () => ({ getBankAccounts: vi.fn() }));
vi.mock('@/components/enrollment/BankAccountList', () => ({ default: () => null }));

import { getApplyView } from '@/components/courses/ApplyCard';
import PaymentGuide from '@/components/enrollment/PaymentGuide';
import { formatKstDateTime, isPastDate } from '@/lib/kst';
import type { RecruitState } from '@/lib/recruit';
import type { EnrollmentStatus } from '@/lib/types';

const view = (state: RecruitState, o: { status?: EnrollmentStatus; login?: boolean; note?: string } = {}) =>
  getApplyView({
    course: { id: 'c1', slug: 's1', nextRecruitNote: o.note ?? null },
    state,
    enrollment: o.status ? { status: o.status, paymentDueAt: '2026-12-30T18:00:00Z' } : null,
    isLoggedIn: o.login ?? Boolean(o.status),
  });

test('모집 중일 때만 신청으로 이어진다', () => {
  expect(view('recruiting', { login: true }).action?.href).toBe('/courses/s1/apply');
  expect(view('recruiting').action?.href).toBe('/sign-in?redirect=/courses/s1');
  for (const s of ['preparing-next', 'preparing-first', 'closed', 'full'] as const) {
    for (const status of [undefined, 'rejected', 'expired'] as const) {
      expect(view(s, { login: true, status }).action?.href).not.toMatch(/apply|sign-in/);
    }
  }
});

test('준비 중은 전화, 마감은 다른 강좌로 보낸다', () => {
  expect(view('preparing-next').action?.href).toMatch(/^tel:\d+$/);
  expect(view('preparing-first').action?.href).toMatch(/^tel:\d+$/);
  expect(view('closed').action?.href).toBe('/courses');
  expect(view('full').action?.href).toBe('/courses');
});

test('다음 모집 안내 문구는 모집 중이 아닌 모든 상태에 나온다', () => {
  for (const s of ['preparing-next', 'preparing-first', 'closed', 'full'] as const) {
    expect(view(s, { note: '2027년 3월' }).message).toContain('다음 모집: 2027년 3월');
  }
  expect(view('recruiting', { note: '2027년 3월' }).message).not.toContain('다음 모집');
});

test('승인·입금 대기 회원은 모집 상태와 상관없이 자기 상태를 본다', () => {
  expect(view('closed', { status: 'approved' }).action?.href).toBe('/learn/c1');
  const pending = view('closed', { status: 'pending' });
  expect(pending.badge.label).toBe('입금 대기 중');
  expect(pending.action).toBeNull();
  expect(pending.paymentDueAt).toBe('2026-12-30T18:00:00Z');
});

test('입금 기한은 한국 시각까지 보인다', () => {
  expect(renderToStaticMarkup(PaymentGuide({ paymentDueAt: '2026-12-30T18:00:00Z' }))).toContain('2026년 12월 31일 오전 3:00까지');
});

test('종료일 다음 날부터 지난 기수다', () => {
  expect(isPastDate('2026-12-28', '2026-12-28')).toBe(false);
  expect(isPastDate('2026-12-27', '2026-12-28')).toBe(true);
  expect(isPastDate(null, '2026-12-28')).toBe(false);
});

test('한국 시각의 자정과 정오 표기', () => {
  expect(formatKstDateTime('2026-12-30T15:05:00Z')).toBe('2026년 12월 31일 오전 12:05');
  expect(formatKstDateTime('2026-12-31T03:00:00Z')).toBe('2026년 12월 31일 오후 12:00');
  expect(formatKstDateTime('2026-12-31T14:59:00Z')).toBe('2026년 12월 31일 오후 11:59');
});
