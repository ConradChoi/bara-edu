import { expect, test } from 'vitest';
import { defaultNoticeConfig } from '@/data/notice-config';
import { siteConfig } from '@/data/site-config';

// 이관 완료·안정화 공지(2026-11-29): 대표 요청(2026-12-06)으로 12월 15일(화)까지 연장, 12-16 00:00 KST부터 자동 숨김.
test('안정화 공지는 켜져 있고 종료 시각 값이 12-16 00:00 KST다', () => {
  expect(defaultNoticeConfig.enabled).toBe(true);
  expect(Date.parse(defaultNoticeConfig.endsAt!)).toBe(Date.parse('2026-12-15T15:00:00Z'));
  expect(defaultNoticeConfig.id).toBe('notice-2026-migration-stabilization-v1');
});

test('팝업에 적힌 안정화 기간 마지막 날이 종료 시각 전날(KST)과 같다', () => {
  const end = new Date(Date.parse(defaultNoticeConfig.endsAt!) - 1 + 9 * 3600 * 1000); // 종료 직전 KST
  const label = `${end.getUTCFullYear()}년 ${end.getUTCMonth() + 1}월 ${end.getUTCDate()}일(${'일월화수목금토'[end.getUTCDay()]})까지`;
  expect(defaultNoticeConfig.items?.some((t) => t.includes(label))).toBe(true);
});

test('문의처는 사업자 정보와 같은 번호·시간', () => {
  expect(defaultNoticeConfig.footer).toContain(siteConfig.phone);
  expect(defaultNoticeConfig.footer).toContain(siteConfig.supportHours);
});
