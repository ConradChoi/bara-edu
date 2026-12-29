import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, beforeAll, expect, test } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { MemoryMailer } from '../src/mail/mailer.js';
import { MemoryStorage } from '../src/storage/storage.js';
import { loadConfig } from '../src/config.js';
import { createSession } from '../src/auth/sessions.js';
import { setupTestDb } from './helpers/db.js';

const KEY = 'k'.repeat(32);
let ctx: Awaited<ReturnType<typeof setupTestDb>>;
let app: FastifyInstance;
let n = 0;
beforeAll(async () => {
  ctx = await setupTestDb();
  app = buildApp({ config: loadConfig({ DATABASE_URL: 'postgresql://x/x', BARA_SERVICE_KEY: KEY }), pool: ctx.pool, mailer: new MemoryMailer(), storage: new MemoryStorage() });
  await app.ready();
});
afterAll(async () => {
  await app.close();
  await ctx.close();
});

const q = async (sql: string, p: unknown[] = []) => (await ctx.adminPool.query(sql, p)).rows;
const user = async () => {
  const id = (await q('insert into auth.users (email, email_confirmed_at) values ($1, now()) returning id', [`co${++n}@example.com`]))[0].id as string;
  return { id, token: (await createSession(ctx.pool, id, 30)).token };
};
const course = async (status = 'active') =>
  (await q('insert into courses (title, slug, fee, status, seats) values ($1,$1,480000,$2,2) returning id, slug', [`co${++n}`, status]))[0] as { id: string; slug: string };
const enroll = (u: string, c: string, status: string) => q('insert into enrollments (user_id, course_id, status) values ($1,$2,$3)', [u, c, status]);
const call = (name: string, params: unknown, token?: string, key: string | null = KEY) =>
  app.inject({ method: 'POST', url: `/v1/op/${name}`, payload: { params }, headers: { ...(key ? { 'x-bara-service-key': key } : {}), ...(token ? { 'x-bara-session': token } : {}) } });

test('courses.seatsTaken: 로그인하지 않아도 승인된 인원수만 강좌별로 돌려준다', async () => {
  const [a, b, c] = [await course(), await course(), await course()];
  const [u1, u2, u3] = [await user(), await user(), await user()];
  await enroll(u1.id, a.id, 'approved');
  await enroll(u2.id, a.id, 'approved');
  await enroll(u3.id, a.id, 'pending');
  await enroll(u3.id, b.id, 'rejected');
  await enroll(u1.id, c.id, 'approved');
  const r = await call('courses.seatsTaken', { courseIds: [a.id, b.id] });
  expect(r.statusCode, r.body).toBe(200);
  expect(r.json().data).toEqual([{ courseId: a.id, taken: 2 }]);
  expect((await call('courses.seatsTaken', { courseIds: [a.id] }, u3.token)).json().data).toEqual([{ courseId: a.id, taken: 2 }]);
  expect((await call('courses.seatsTaken', { courseIds: [] })).json().data).toEqual([]);
});

test('courses.seatsTaken: 서비스 키가 없거나 형식이 틀리면 거절한다', async () => {
  expect((await call('courses.seatsTaken', { courseIds: [] }, undefined, null)).statusCode).toBe(401);
  for (const p of [{}, { courseIds: ['x'] }, { courseIds: 'x' }, { courseIds: Array(501).fill('00000000-0000-0000-0000-000000000000') }, { courseIds: [], extra: 1 }])
    expect((await call('courses.seatsTaken', p)).statusCode, JSON.stringify(p).slice(0, 60)).toBe(400);
});

test('courses.mine: 공개가 끝난 강좌라도 본인이 신청했거나 수료한 것만 돌려준다', async () => {
  const [mine, cert, other] = [await course('closed'), await course('closed'), await course('closed')];
  const [u, v] = [await user(), await user()];
  await enroll(u.id, mine.id, 'pending');
  await q('insert into certificates (user_id, course_id) values ($1,$2)', [u.id, cert.id]);
  await enroll(v.id, other.id, 'pending');
  const data = (await call('courses.mine', {}, u.token)).json().data as { id: string }[];
  expect(data).toHaveLength(2);
  expect(data).toEqual(expect.arrayContaining([
    { id: mine.id, slug: mine.slug, title: mine.slug, fee: 480000 },
    { id: cert.id, slug: cert.slug, title: cert.slug, fee: 480000 },
  ]));
  expect((await call('courses.mine', {})).statusCode).toBe(401);
});

test('로그인 없이 전체 권한으로 도는 public 오퍼레이션은 courses.seatsTaken뿐이다', () => {
  const dir = new URL('../src/ops/', import.meta.url);
  const src = readdirSync(dir).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  expect([...src.matchAll(/name: '([^']+)',\s+access: 'public'/g)].map((m) => m[1])).toEqual(['courses.seatsTaken']);
  expect(src.match(/access: 'public'/g)).toHaveLength(1);
});
