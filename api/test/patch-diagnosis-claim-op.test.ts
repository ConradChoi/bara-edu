import { afterAll, beforeAll, expect, test } from 'vitest';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupTestDb } from './helpers/db.js';

// 2026-12-29 패치: 연락처 확인 없이 연결하던 claim_diagnosis 실행 권한 회수
const dbDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db');
let ctx: Awaited<ReturnType<typeof setupTestDb>>;
beforeAll(async () => {
  ctx = await setupTestDb();
});
afterAll(async () => {
  await ctx.close();
});

test('옛 상태에서 두 번 적용해도 권한만 회수되고 함수는 남는다', async () => {
  const patch = await readFile(path.join(dbDir, 'patches', '2026-12-29-diagnosis-claim-op.sql'), 'utf8');
  const can = async () => (await ctx.adminPool.query("select has_function_privilege('bara_edu_authenticated', 'public.claim_diagnosis(uuid)', 'execute') ok")).rows[0].ok;
  await ctx.adminPool.query('grant execute on function public.claim_diagnosis(uuid) to bara_edu_authenticated');
  expect(await can()).toBe(true);
  for (let i = 0; i < 2; i++) await ctx.adminPool.query(`begin; set local role bara_edu_service; ${patch}; commit;`);
  expect(await can()).toBe(false);
  const line = patch.split('\n').find((l) => l.startsWith('revoke'))!;
  for (const f of ['02-schema.sql', '03-grants.sql']) expect(await readFile(path.join(dbDir, f), 'utf8')).toContain(line);
});
