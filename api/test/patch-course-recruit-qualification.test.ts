import { afterAll, beforeAll, expect, test } from 'vitest';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupTestDb } from './helpers/db.js';

// 2026-12-28 패치: 강좌 모집 상태·자격 정보 컬럼 7개와 체크 제약 2개.
const dbDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db');
const COLS = ['recruit_status', 'next_recruit_note', 'qualification_name', 'qualification_type', 'qualification_number', 'qualification_issuer', 'qualification_issue_fee'];
let ctx: Awaited<ReturnType<typeof setupTestDb>>;
let patch: string;

beforeAll(async () => {
  ctx = await setupTestDb();
  patch = await readFile(path.join(dbDir, 'patches', '2026-12-28-course-recruit-qualification.sql'), 'utf8');
});
afterAll(async () => {
  await ctx.close();
});
const q = async (sql: string, params: unknown[] = []) => (await ctx.adminPool.query(sql, params)).rows;
const applyPatch = async () => {
  const c = await ctx.adminPool.connect();
  try {
    await c.query('begin');
    await c.query('set local role bara_edu_service');
    await c.query(patch);
    await c.query('commit');
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally {
    c.release();
  }
};

test('패치 내용은 02-schema.sql에도 그대로 있고 courses만 바꾼다', async () => {
  const body = patch.slice(patch.indexOf('alter table')).trim();
  const schema = await readFile(path.join(dbDir, '02-schema.sql'), 'utf8');
  expect(schema).toContain(body);
  // 테이블 소유자 역할로 실행돼야 한다: 관리자 계정은 슈퍼유저가 아니라서 reset role 뒤에 두면 실패한다
  expect(schema.trimEnd().endsWith('reset role;')).toBe(true);
  expect(schema.match(/^reset role;$/gm)).toHaveLength(1);
  for (const s of body.split(';').map((x) => x.trim()).filter(Boolean)) expect(s).toMatch(/^alter table courses (add|drop) (column|constraint) /);
});

test('컬럼이 없던 DB에 적용하면 기존 강좌는 open·자격 정보 없음이 되고, 두 번 적용해도 값이 유지된다', async () => {
  await q(`alter table courses ${COLS.map((c) => `drop column ${c} cascade`).join(', ')}`);
  const id = (await q("insert into courses (title, slug, fee, status, seats) values ('a','a',0,'active',1) returning id"))[0].id;
  await applyPatch();
  expect((await q(`select ${COLS.join(', ')} from courses where id = $1`, [id]))[0]).toEqual({ ...Object.fromEntries(COLS.map((c) => [c, null])), recruit_status: 'open' });
  await q("update courses set recruit_status = 'preparing' where id = $1", [id]);
  await applyPatch();
  expect((await q('select recruit_status from courses where id = $1', [id]))[0].recruit_status).toBe('preparing');
});

test('제약: 모집 상태 값, 자격 정보는 네 항목 모두 또는 없음, 발급비는 0 이상', async () => {
  const set = (sql: string) => q(`update courses set ${sql}`);
  await expect(set("recruit_status = 'x'")).rejects.toThrow(/courses_recruit_status_check/);
  await expect(set("qualification_name = '자격'")).rejects.toThrow(/courses_qualification_check/);
  const all = (type: string, fee: string) => `qualification_name = 'n', qualification_type = '${type}', qualification_number = '1', qualification_issuer = 'i', qualification_issue_fee = ${fee}`;
  await expect(set(all('national', '0'))).rejects.toThrow(/courses_qualification_check/);
  await expect(set(all('registered', '-1'))).rejects.toThrow(/courses_qualification_check/);
  await set(all('registered', 'null'));
});
