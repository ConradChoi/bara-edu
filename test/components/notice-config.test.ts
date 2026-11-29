import { expect, test } from 'vitest';
import { defaultNoticeConfig } from '@/data/notice-config';
import { siteConfig } from '@/data/site-config';

// 이관 완료·안정화 공지(2026-11-29): 12월 5일(토)까지만, 12-06 00:00 KST부터 자동 숨김.
test('안정화 공지는 켜져 있고 종료 시각 값이 12-06 00:00 KST다', () => {
  expect(defaultNoticeConfig.enabled).toBe(true);
  expect(Date.parse(defaultNoticeConfig.endsAt!)).toBe(Date.parse('2026-12-05T15:00:00Z'));
  expect(defaultNoticeConfig.id).not.toBe('notice-2026-service-migration-v4');
});

test('문의처는 사업자 정보와 같은 번호·시간', () => {
  expect(defaultNoticeConfig.footer).toContain(siteConfig.phone);
  expect(defaultNoticeConfig.footer).toContain(siteConfig.supportHours);
});
