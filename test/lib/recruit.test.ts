import { expect, test } from 'vitest';
import { getRecruitState, isRecruiting } from '@/lib/recruit';

const T = '2026-12-28';
const c = (recruitStatus: 'open' | 'preparing' | 'closed', startDate: string | null = null, endDate: string | null = null) => ({ recruitStatus, startDate, endDate });

test('종료일 당일까지 모집 중이고 다음 날부터 마감이다', () => {
  expect(isRecruiting('open', T, T)).toBe(true);
  expect(isRecruiting('open', '2026-12-27', T)).toBe(false);
  expect(isRecruiting('open', null, T)).toBe(true);
});

test('화면 상태 5가지', () => {
  expect(getRecruitState(c('open'), false, T)).toBe('recruiting');
  expect(getRecruitState(c('open'), true, T)).toBe('full');
  expect(getRecruitState(c('open', '2026-01-01', '2026-12-27'), true, T)).toBe('closed');
  expect(getRecruitState(c('closed'), false, T)).toBe('closed');
  expect(getRecruitState(c('preparing', '2026-01-01'), true, T)).toBe('preparing-next');
  expect(getRecruitState(c('preparing', T), false, T)).toBe('preparing-next');
  expect(getRecruitState(c('preparing', '2027-03-01'), false, T)).toBe('preparing-first');
  expect(getRecruitState(c('preparing'), false, T)).toBe('preparing-first');
});
