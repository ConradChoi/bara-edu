import { afterAll, beforeAll, expect, test } from 'vitest';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupTestDb } from './helpers/db.js';

// 2026-12-28 패치: 홈 배너 표. 공개한 배너만 누구나 읽고, 쓰기는 관리자만 한다.
const dbDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db');
let ctx: Awaited<ReturnType<typeof setupTestDb>>;
let patch: string;
beforeAll(async () => {
  ctx = await setupTestDb();
  patch = await readFile(path.join(dbDir, 'patches', '2026-12-28-home-banners.sql'), 'utf8');
});
afterAll(async () => {
  await ctx.close();
});
const q = async (sql: string, params: unknown[] = []) => (await ctx.adminPool.query(sql, params)).rows;

async function as(role: string, sql: string) {
  const c = await ctx.adminPool.connect();
  try {
    await c.query('begin');
    await c.query(`set local role ${role}`);
    const r = await c.query(sql);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally {
    c.release();
  }
}
const add = (over: Record<string, unknown> = {}) => {
  const row = { title: '제목', link_label: '보기', link_url: '/courses', ...over };
  const cols = Object.keys(row);
  return q(`insert into home_banners (${cols.join(', ')}) values (${cols.map((_, i) => `$${i + 1}`).join(', ')}) returning *`, Object.values(row));
};

test('패치 내용은 02-schema.sql에도 그대로 있다', async () => {
  const body = patch.slice(patch.indexOf('create table')).trim();
  const schema = await readFile(path.join(dbDir, '02-schema.sql'), 'utf8');
  expect(schema).toContain(body);
  expect(schema.trimEnd().endsWith('reset role;')).toBe(true);
});

test('표가 없던 DB에 적용하고, 두 번 적용해도 등록한 배너가 남는다', async () => {
  await q('drop table home_banners');
  await as('bara_edu_service', patch);
  await add();
  await as('bara_edu_service', patch);
  expect(await q('select title, is_active from home_banners')).toEqual([{ title: '제목', is_active: false }]);
  expect((await q("select tableowner from pg_tables where tablename = 'home_banners'"))[0].tableowner).toBe('bara_edu_service');
});

test('권한: 비로그인·회원은 공개한 배너만 읽고 쓸 수 없다', async () => {
  await q('delete from home_banners');
  await add({ title: '숨김' });
  await add({ title: '공개', is_active: true });
  for (const role of ['bara_edu_anon', 'bara_edu_authenticated']) {
    expect((await as(role, 'select title from home_banners')).rows).toEqual([{ title: '공개' }]);
    await expect(as(role, "insert into home_banners (title, link_label, link_url) values ('a','a','/')")).rejects.toThrow(/row-level security/);
    expect((await as(role, "update home_banners set title = 'x'")).rowCount).toBe(0);
    expect((await as(role, 'delete from home_banners')).rowCount).toBe(0);
  }
});

test('제약: 사이트 안 주소만, 사진은 형식과 내용이 함께', async () => {
  for (const link_url of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:1', '', '/a b', '/\t/x']) {
    await expect(add({ link_url })).rejects.toThrow(/link_url_check/);
  }
  for (const link_url of ['/', '/courses/도형-1?a=1#b']) await add({ link_url });
  await expect(add({ image_type: 'image/svg+xml', image_data: 'x' })).rejects.toThrow(/image_type_check/);
  await expect(add({ image_type: 'image/png' })).rejects.toThrow(/home_banners_image_check/);
  await expect(add({ title: '' })).rejects.toThrow(/title_check/);
});
