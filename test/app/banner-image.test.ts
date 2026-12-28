import { beforeEach, expect, test, vi } from 'vitest';

let row: Record<string, unknown> | null = null;
let error: unknown = null;
const selected: string[] = [];
vi.mock('@/lib/db/server', () => ({
  createClient: async () => ({
    from: () => {
      const b = { select: (c: string) => (selected.push(c), b), eq: () => b, maybeSingle: async () => ({ data: row, error }) };
      return b;
    },
  }),
}));

import { GET } from '@/app/banner-image/[id]/route';

let n = 0;
let id = '';
const at = '2026-12-28T00:00:00Z';
const V = `?v=${Date.parse(at)}`;
const get = (search = V, i = id) => GET(new Request(`http://x/banner-image/${i}${search}`), { params: Promise.resolve({ id: i }) });
const banner = (over = {}) => ({ image_type: 'image/jpeg', image_data: Buffer.from('abc').toString('base64'), is_active: true, updated_at: at, ...over });
beforeEach(() => { id = `11111111-2222-3333-4444-${String(++n).padStart(12, '0')}`; row = null; error = null; selected.length = 0; });
const reads = () => selected.filter((c) => c.includes('image_data')).length;

test('형식이 틀린 주소는 DB에 묻지 않고 404', async () => {
  expect((await get(V, "1' or 1=1")).status).toBe(404);
  for (const s of ['', '?v=', '?v=a', `${V}&x=1`, `?x=1&v=1`]) expect((await get(s)).status).toBe(404);
  expect(selected).toEqual([]);
});

test('고친 시각이 다르면 사진을 읽지 않고 404', async () => {
  row = banner();
  const res = await get('?v=1');
  expect([res.status, res.headers.get('cache-control')]).toEqual([404, 'no-store']);
  expect(reads()).toBe(0);
});

test('공개한 배너 사진: 한 시간 저장, 같은 사진은 DB에서 한 번만 읽는다', async () => {
  row = banner();
  const [a] = await Promise.all([get(), get(), get()]);
  expect(a.headers.get('content-type')).toBe('image/jpeg');
  expect(a.headers.get('x-content-type-options')).toBe('nosniff');
  expect(a.headers.get('cache-control')).toBe('public, max-age=3600');
  expect(await a.text()).toBe('abc');
  await get();
  expect(reads()).toBe(1);
});

test('기억한 사진도 숨기거나 지우면 주지 않는다', async () => {
  row = banner();
  await get();
  row = banner({ is_active: false });
  expect((await get()).headers.get('cache-control')).toBe('private, no-store');
  row = null;
  expect((await get()).status).toBe(404);
});

test('조회 실패는 503이고 기억하지 않는다', async () => {
  error = { message: 'down' };
  expect((await get()).status).toBe(503);
  error = null;
  row = banner({ image_data: null });
  expect((await get()).status).toBe(503);
  row = banner();
  expect((await get()).status).toBe(200);
});
