import { beforeEach, expect, test, vi } from 'vitest';

let result: { data: unknown; error: unknown };
const eq = vi.fn();
vi.mock('@/lib/db/server', () => ({
  createClient: async () => ({
    from: () => {
      const b: Record<string, unknown> = {
        select: () => b, limit: () => b, order: () => b,
        eq: (...a: unknown[]) => (eq(...a), b),
        then: (res: (r: unknown) => unknown) => Promise.resolve(result).then(res),
      };
      return b;
    },
  }),
}));
import { getAllBanners, getHomeBanners } from '@/lib/banners';

const row = { id: 'x', title: 't', body: null, link_label: 'l', link_url: '/', image_type: 'image/jpeg', is_active: true, updated_at: '2026-12-28T00:00:00Z' };
beforeEach(() => { eq.mockClear(); vi.spyOn(console, 'error').mockImplementation(() => {}); });

test('홈은 공개한 배너만 묻는다(관리자로 로그인해도 숨긴 배너가 섞이지 않게)', async () => {
  result = { data: [row, { ...row, image_type: null }], error: null };
  const out = await getHomeBanners();
  expect(eq).toHaveBeenCalledWith('is_active', true);
  expect(out.map((b) => b.imageUrl)).toEqual([`/banner-image/x?v=${Date.parse(row.updated_at)}`, null]);
});

test('조회가 실패하면 홈은 빈 목록, 관리자 화면은 오류', async () => {
  result = { data: null, error: { message: 'unknown table: home_banners' } };
  expect(await getHomeBanners()).toEqual([]);
  await expect(getAllBanners()).rejects.toThrow();
});
