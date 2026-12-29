import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { MemoryMailer } from '../src/mail/mailer.js';
import { MemoryStorage } from '../src/storage/storage.js';
import { loadConfig } from '../src/config.js';
import { createSession } from '../src/auth/sessions.js';
import { stripStoredPhotos } from '../scripts/strip-photo-metadata.js';
import { setupTestDb } from './helpers/db.js';
import { jpeg } from './helpers/photos.js';

// 동의 기록과 주소·사진 지우기. 설계: docs/02-design/features/bara-edu-lms.privacy-hardening.md
const KEY = 'k'.repeat(32);
const ORIGIN = 'https://bara-edu.kr';
const dbDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db');
const CONSENT = { ageConfirmed: true, noticeVersion: 'signup-v2' };
let ctx: Awaited<ReturnType<typeof setupTestDb>>;
let app: FastifyInstance;
let mailer: MemoryMailer;
let storage: MemoryStorage;
let n = 0;

const q = async (sql: string, p: unknown[] = []) => (await ctx.adminPool.query(sql, p)).rows;
beforeAll(async () => {
  ctx = await setupTestDb();
  mailer = new MemoryMailer();
  storage = new MemoryStorage();
  app = buildApp({ config: loadConfig({ DATABASE_URL: 'postgresql://x/x', BARA_SERVICE_KEY: KEY }), pool: ctx.pool, mailer, storage });
  await app.ready();
  await q('delete from legal_documents');
  for (const [type, slug, version, published] of [
    ['terms', 'terms', 1, false],
    ['terms', 'terms', 2, true],
    ['terms', 'terms', 3, false], // 작성 중인 초안은 세지 않는다
    ['privacy', 'privacy', 4, true],
  ])
    await q('insert into legal_documents (type, slug, title, content, version, is_published) values ($1, $2, $2, $2, $3, $4)', [type, slug, version, published]);
});
afterAll(async () => {
  await app.close();
  await ctx.close();
});
beforeEach(async () => {
  mailer.sent.length = 0;
  await q('truncate auth.rate_events');
});

const post = async (url: string, payload: object = {}, token?: string) => {
  const r = await app.inject({ method: 'POST', url, payload, headers: { 'x-bara-service-key': KEY, ...(token ? { 'x-bara-session': token } : {}) } });
  await new Promise<void>((ok) => setImmediate(ok));
  return r;
};
const linkToken = () => new URL(mailer.sent.at(-1)!.link).searchParams.get('token')!;
const signup = (email: string, over: Record<string, unknown> = {}) =>
  post('/v1/auth/signup', { email, password: 'rightpass1', name: '홍길동', origin: ORIGIN, consent: CONSENT, ...over });
const idOf = async (email: string) => (await q('select id from auth.users where email = $1', [email]))[0].id as string;
const records = (userId: string) =>
  q('select kind, course_id, notice_version, terms_version, privacy_version, refund_version, age_confirmed, agreed_at from auth.consent_records where user_id = $1 order by agreed_at', [userId]);
async function member() {
  const id = (await q('insert into auth.users (email, email_confirmed_at) values ($1, now()) returning id', [`m${++n}@example.com`]))[0].id as string;
  return { id, token: (await createSession(ctx.pool, id, 30)).token };
}
const course = async () => (await q("insert into courses (title, slug, fee, status, seats) values ($1, $1, 0, 'active', 5) returning id", [`cr${++n}`]))[0].id as string;

test('패치 내용은 01-auth.sql에도 그대로 있고, 두 번 적용해도 기록이 남는다', async () => {
  const patch = await readFile(path.join(dbDir, 'patches', '2026-12-29-consent-records.sql'), 'utf8');
  const auth = await readFile(path.join(dbDir, '01-auth.sql'), 'utf8');
  expect(auth).toContain(patch.slice(patch.indexOf('-- ===== 동의 기록 시작')).trim());
  const run = async () => {
    const c = await ctx.adminPool.connect();
    try {
      await c.query(`begin; set local role bara_edu_service; ${patch} commit;`);
    } finally {
      c.release();
    }
  };
  await q('drop table auth.consent_records; alter table auth.signup_attempts drop column consent');
  await run();
  const m = await member();
  await q("insert into auth.consent_records (user_id, kind, notice_version, age_confirmed) values ($1, 'signup', 'x', true)", [m.id]);
  await run();
  expect(await records(m.id)).toHaveLength(1);
});

test('웹 역할은 동의 기록을 읽거나 쓸 수 없다', async () => {
  for (const role of ['bara_edu_anon', 'bara_edu_authenticated', 'bara_edu_app'])
    expect((await q("select has_table_privilege($1, 'auth.consent_records', 'select, insert, update, delete') as ok", [role]))[0].ok, role).toBe(false);
});

test('가입: 확정하기 전에는 기록이 없고, 확정하면 화면에서 동의한 때와 게시 중인 문서 버전이 남는다', async () => {
  expect((await signup('a1@bara-edu.kr')).statusCode).toBe(200);
  const id = await idOf('a1@bara-edu.kr');
  await q("update auth.signup_attempts set created_at = now() - interval '2 hours' where user_id = $1", [id]);
  const [{ created_at }] = await q('select created_at from auth.signup_attempts where user_id = $1', [id]);
  expect(await records(id)).toEqual([]);
  expect((await post('/v1/auth/signup-link/complete', { token: linkToken(), password: 'rightpass1' })).statusCode).toBe(200);
  expect(await records(id)).toEqual([
    { kind: 'signup', course_id: null, notice_version: 'signup-v2', terms_version: 2, privacy_version: 4, refund_version: null, age_confirmed: true, agreed_at: created_at },
  ]);
});

test('가입: 옛 화면(동의 칸 없음)도 받되 기록은 남기지 않고, 14세 확인이 거짓이거나 형식이 틀리면 거절한다', async () => {
  expect((await signup('a2@bara-edu.kr', { consent: undefined })).statusCode).toBe(200);
  await post('/v1/auth/signup-link/complete', { token: linkToken(), password: 'rightpass1' });
  expect(await records(await idOf('a2@bara-edu.kr'))).toEqual([]);
  for (const consent of [{ ...CONSENT, ageConfirmed: false }, { ageConfirmed: true }, { ...CONSENT, noticeVersion: '<b>' }, { ...CONSENT, more: 1 }, null])
    expect((await signup('a3@bara-edu.kr', { consent })).statusCode, JSON.stringify(consent)).toBe(400);
});

test('비밀번호 재설정으로 가입이 끝나면 남이 만든 시도일 수 있어 동의를 기록하지 않는다', async () => {
  await signup('r1@bara-edu.kr');
  await q('truncate auth.rate_events');
  await post('/v1/auth/request-reset', { email: 'r1@bara-edu.kr', origin: ORIGIN });
  expect((await post('/v1/auth/reset-password', { token: linkToken(), newPassword: 'newpass123' })).statusCode).toBe(200);
  expect(await records(await idOf('r1@bara-edu.kr'))).toEqual([]);
});

test('수강 신청: 접수된 신청에만 기록이 남고, 재신청은 새 기록을 더한다', async () => {
  const m = await member();
  const c = await course();
  const apply = async (params: object) => (await post('/v1/op/enrollments.apply', { params }, m.token)).json().data?.result;
  expect(await apply({ courseId: c, noticeVersion: 'apply-v2' })).toBe('ok');
  expect(await apply({ courseId: c, noticeVersion: 'apply-v2' })).toBe('already_active');
  expect(await records(m.id)).toEqual([expect.objectContaining({ kind: 'enrollment', course_id: c, notice_version: 'apply-v2', terms_version: 2, privacy_version: 4, age_confirmed: null })]);
  await q("update enrollments set status = 'rejected' where user_id = $1", [m.id]);
  expect(await apply({ courseId: c, noticeVersion: 'apply-v3' })).toBe('ok');
  expect(await records(m.id)).toHaveLength(2);
  expect(await apply({ courseId: await course() })).toBe('ok'); // 옛 화면
  expect(await records(m.id)).toHaveLength(2);
  expect((await post('/v1/op/enrollments.apply', { params: { courseId: c, noticeVersion: 'A B' } }, m.token)).statusCode).toBe(400);
});

test('탈퇴: 가입 동의는 지우고 수강 신청 동의는 거래 기록과 함께 남긴다', async () => {
  const m = await member();
  const c = await course();
  await q("insert into enrollments (user_id, course_id, status) values ($1, $2, 'rejected')", [m.id, c]);
  await q("insert into auth.consent_records (user_id, kind, course_id, notice_version, age_confirmed) values ($1, 'signup', null, 'signup-v2', true), ($1, 'enrollment', $2, 'apply-v2', null)", [m.id, c]);
  const r = await post('/v1/account/withdraw', { reason: 'other' }, m.token);
  expect(r.statusCode, r.body).toBe(200);
  expect((await records(m.id)).map((x) => x.kind)).toEqual(['enrollment']);
});

test('주소·사진 지우기: 본인 것만 지우고, 파일을 못 지우면 아무것도 바뀌지 않는다', async () => {
  const [a, b] = [await member(), await member()];
  for (const { id } of [a, b]) {
    await q("update profiles set address = '서울', photo_path = id::text || '/photo' where id = $1", [id]);
    await storage.put(`${id}/photo`, Buffer.from('x'), 'image/png');
  }
  const mine = (id: string) => q('select address, photo_path from profiles where id = $1', [id]).then((r) => r[0]);
  expect((await post('/v1/account/contact/delete')).statusCode).toBe(401);

  const fail = vi.spyOn(storage, 'remove').mockRejectedValueOnce(new Error('S3'));
  expect((await post('/v1/account/contact/delete', {}, a.token)).statusCode).toBeGreaterThanOrEqual(500);
  fail.mockRestore();
  expect(await mine(a.id)).toEqual({ address: '서울', photo_path: `${a.id}/photo` });

  expect((await post('/v1/account/contact/delete', {}, a.token)).statusCode).toBe(200);
  expect(await mine(a.id)).toEqual({ address: null, photo_path: null });
  expect(storage.objects.has(`${a.id}/photo`)).toBe(false);
  expect(await mine(b.id)).toEqual({ address: '서울', photo_path: `${b.id}/photo` });
  expect(storage.objects.has(`${b.id}/photo`)).toBe(true);
});

test('저장된 사진 정리: 확인만 하면 그대로 두고, --apply면 위치 정보를 지운다', async () => {
  await q('update profiles set photo_path = null');
  storage.objects.clear();
  const [a, bad, gone] = [await member(), await member(), await member()];
  for (const { id } of [a, bad, gone]) await q("update profiles set photo_path = id::text || '/photo' where id = $1", [id]);
  await storage.put(`${a.id}/photo`, jpeg(6, 'GPS-37.47'), 'image/jpeg');
  await storage.put(`${bad.id}/photo`, Buffer.from('깨진 파일'), 'image/jpeg');
  const has = () => storage.objects.get(`${a.id}/photo`)!.body.includes('GPS-37.47');
  const lines: string[] = [];
  const run = (apply: boolean) => stripStoredPhotos(ctx.pool, storage, apply, (l) => lines.push(l));
  expect(await run(false)).toEqual({ total: 3, clean: 0, changed: 1, missing: 1, skipped: 0, failed: 1 });
  expect(has()).toBe(true);
  expect(await run(true)).toMatchObject({ changed: 1 });
  expect(has()).toBe(false);
  expect(await run(true)).toMatchObject({ clean: 1, changed: 0 });
});
