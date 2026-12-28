import { beforeEach, expect, test, vi } from 'vitest';
import { BANNER_IMAGE_MAX_BYTES, BANNER_MAX } from '@/lib/banner-rules';

type Row = Record<string, unknown>;
let rows: Row[] = [];
let writes: [string, Row | null, unknown][] = [];
let admin = true;
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(to); } }));
vi.mock('@/lib/supabase/require-admin', () => ({
  requireAdminClient: async () => {
    if (!admin) throw new Error('/sign-in');
    return {
      from: () => {
        let id: unknown = null;
        let write: [string, Row | null] | null = null;
        const b: Record<string, unknown> = {
          select: () => b, order: () => b,
          eq: (_: string, v: unknown) => ((id = v), b),
          insert: (v: Row) => ((write = ['insert', v]), b),
          update: (v: Row) => ((write = ['update', v]), b),
          delete: () => ((write = ['delete', null]), b),
          then: (res: (r: unknown) => unknown) => {
            if (write) writes.push([...write, id]);
            return Promise.resolve({ data: id ? rows.filter((r) => r.id === id) : [...rows], error: null }).then(res);
          },
        };
        return b;
      },
    };
  },
}));

const a = await import('@/app/actions/admin-banners');

const base = { title: '제목', body: '', linkLabel: '보기', linkUrl: '/courses' };
const form = (over: Record<string, string | File> = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ ...base, ...over })) f.set(k, v);
  return f;
};
const run = (p: Promise<unknown>) => p.then((r) => (r ? `!${(r as { error: string }).error}` : ''), (e: Error) => e.message.replace('/admin/banners', ''));
const jpg = (size = 10) => { const b = new Uint8Array(size); b.set([0xff, 0xd8, 0xff]); return new File([b], 'x.jpg', { type: 'image/jpeg' }); };
beforeEach(() => { rows = []; writes = []; admin = true; });

test('추가: 맨 뒤 순서로 넣고, 공개 여부는 DB 기본값(숨김)에 맡긴다', async () => {
  rows = [{ id: 'x', order: 4 }];
  expect(await run(a.createBanner(form({ title: ' 첫 줄\r\n둘째 줄 ', image: jpg() })))).toBe('?success=created');
  expect(writes[0][1]).toMatchObject({ title: '첫 줄\n둘째 줄', body: null, order: 5, image_type: 'image/jpeg' });
  expect(writes[0][1]).not.toHaveProperty('is_active');
});

test('사이트 밖 주소와 빈 값·긴 값은 저장하지 않는다', async () => {
  for (const linkUrl of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '', '/a b', '/\t/evil.example']) {
    expect(await run(a.createBanner(form({ linkUrl })))).toBe('!validation');
  }
  expect(await run(a.createBanner(form({ title: ' ' })))).toBe('!validation');
  expect(await run(a.createBanner(form({ title: '가'.repeat(41) })))).toBe('!validation');
  expect(writes).toEqual([]);
});

test('사진은 내용으로 확인하고 크기를 제한한다', async () => {
  const svg = new File(['<svg onload="x"/>'], 'x.jpg', { type: 'image/jpeg' });
  expect(await run(a.createBanner(form({ image: svg })))).toBe('!image-invalid');
  expect(await run(a.createBanner(form({ image: jpg(BANNER_IMAGE_MAX_BYTES + 1) })))).toBe('!image-too-large');
  expect(writes).toEqual([]);
});

test('최대 개수를 넘기지 않는다', async () => {
  rows = Array.from({ length: BANNER_MAX }, (_, i) => ({ id: `${i}`, order: i }));
  expect(await run(a.createBanner(form()))).toBe('!max-reached');
});

test('수정: 사진을 고르지 않으면 그대로 두고, 지우기를 고르면 비운다', async () => {
  rows = [{ id: 'x', order: 0 }];
  expect(await run(a.updateBanner('x', form()))).toBe('?success=updated');
  expect(writes[0][1]).not.toHaveProperty('image_data');
  await run(a.updateBanner('x', form({ removeImage: 'on' })));
  expect(writes[1][1]).toMatchObject({ image_type: null, image_data: null });
  expect(await run(a.updateBanner('gone', form()))).toBe('!already-processed');
});

test('순서: 옆 배너와 자리를 바꾸고 번호를 다시 매긴다', async () => {
  rows = [{ id: 'x', order: 0 }, { id: 'y', order: 0 }, { id: 'z', order: 7 }];
  expect(await run(a.moveBanner('y', 1))).toBe('?success=reordered');
  expect(writes.map(([, v, id]) => [id, v!.order])).toEqual([['z', 1], ['y', 2]]);
  writes = [];
  expect(await run(a.moveBanner('x', -1))).toBe('');
  expect(writes).toEqual([]);
});

test('관리자가 아니면 아무것도 하지 않는다', async () => {
  admin = false;
  for (const p of [a.createBanner(form()), a.updateBanner('x', form()), a.setBannerActive('x', true), a.moveBanner('x', 1), a.deleteBanner('x')]) {
    expect(await run(p)).toBe('/sign-in');
  }
  expect(writes).toEqual([]);
});

test('줄바꿈은 한 번만 남긴다', async () => {
  await run(a.createBanner(form({ title: '가\n\n나\n다' })));
  expect(writes[0][1]!.title).toBe('가\n나 다');
});
