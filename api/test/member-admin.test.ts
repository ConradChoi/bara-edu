import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { createSession } from '../src/auth/sessions.js';
import { loadConfig } from '../src/config.js';
import { withUser } from '../src/db/context.js';
import { MemoryMailer } from '../src/mail/mailer.js';
import { MemoryStorage } from '../src/storage/storage.js';
import { setupTestDb } from './helpers/db.js';

const KEY = 'k'.repeat(32);
const dbDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'db');
let ctx: Awaited<ReturnType<typeof setupTestDb>>;
let app: FastifyInstance;
let storage: MemoryStorage;
let n = 0;
let admin: { id: string; token: string };
let courseId: string;
let lessonId: string;

const q = async (sql: string, p: unknown[] = []) => (await ctx.adminPool.query(sql, p)).rows;
async function newUser(role = 'learner') {
  const id = (await q("insert into auth.users (email, email_confirmed_at, raw_user_meta_data) values ($1, now(), '{\"name\":\"홍길동\"}') returning id", [`u${++n}@example.com`]))[0].id as string;
  if (role === 'admin') {
    await q('alter table profiles disable trigger protect_profile_privileged_columns');
    await q("update profiles set role = 'admin' where id = $1", [id]);
    await q('alter table profiles enable trigger protect_profile_privileged_columns');
  }
  return { id, token: (await createSession(ctx.pool, id, 30, role === 'admin' ? { mfaMethod: 'totp' } : undefined)).token };
}
const post = (id: string, what: 'hidden' | 'delete', payload: object, token: string | undefined = admin.token) =>
  app.inject({ method: 'POST', url: `/v1/admin/users/${id}/${what}`, payload, headers: { 'x-bara-service-key': KEY, 'x-bara-client-ip': '203.0.113.9', ...(token ? { 'x-bara-session': token } : {}) } });
const exists = async (id: string) => (await q('select 1 from auth.users where id = $1', [id])).length === 1;
const hiddenAt = async (id: string) => (await q('select hidden_at from profiles where id = $1', [id]))[0].hidden_at;
const logs = () => q("select admin_id, target_user_id, action, detail, ip_address from admin_access_logs order by created_at, id");

beforeAll(async () => {
  ctx = await setupTestDb();
  storage = new MemoryStorage();
  app = buildApp({ config: loadConfig({ DATABASE_URL: 'postgresql://x/x', BARA_SERVICE_KEY: KEY }), pool: ctx.pool, mailer: new MemoryMailer(), storage });
  await app.ready();
  admin = await newUser('admin');
  courseId = (await q("insert into courses (title, slug) values ('강좌', 'c') returning id"))[0].id;
  lessonId = (await q("insert into lessons (course_id, title) values ($1, '1강') returning id", [courseId]))[0].id;
});
afterAll(async () => {
  await app.close();
  await ctx.close();
});
beforeEach(() => q('delete from admin_access_logs'));

test('권한: 비로그인 401, 일반 회원 403', async () => {
  const m = await newUser();
  const other = await newUser();
  for (const [what, body] of [['hidden', { hidden: true }], ['delete', { reason: 'spam' }]] as const) {
    expect((await post(m.id, what, body, '')).statusCode).toBe(401);
    expect((await post(m.id, what, body, other.token)).statusCode).toBe(403);
  }
  expect(await exists(m.id)).toBe(true);
  expect(await hiddenAt(m.id)).toBeNull();
});

test('숨기기·해제: 상태와 기록이 남고, 같은 상태를 다시 요청하면 기록하지 않는다', async () => {
  const m = await newUser();
  expect((await post(m.id, 'hidden', { hidden: true })).json()).toEqual({ ok: true });
  const at = await hiddenAt(m.id);
  expect(at).not.toBeNull();
  await post(m.id, 'hidden', { hidden: true });
  expect(await hiddenAt(m.id)).toEqual(at);
  await post(m.id, 'hidden', { hidden: false });
  expect(await hiddenAt(m.id)).toBeNull();
  expect((await logs()).map((l) => [l.admin_id, l.target_user_id, l.action, l.detail, l.ip_address])).toEqual([
    [admin.id, m.id, '수정', '회원 목록에서 숨김', '203.0.113.9'],
    [admin.id, m.id, '수정', '숨김 해제', '203.0.113.9'],
  ]);
});

test('회원은 자기 숨김 표시를 바꿀 수 없다', async () => {
  const m = await newUser();
  await withUser(ctx.pool, m.id, (tx) => tx.query('update profiles set hidden_at = now() where id = $1', [m.id]));
  expect(await hiddenAt(m.id)).toBeNull();
});

test('삭제: 계정·프로필·세션·학습·자가진단·동의·사진이 모두 지워지고 개인정보 없는 기록이 남는다', async () => {
  const m = await newUser();
  await q('insert into progress (user_id, lesson_id) values ($1, $2)', [m.id, lessonId]);
  await q("insert into auth.consent_records (user_id, kind, notice_version, age_confirmed) values ($1, 'signup', 'v', true)", [m.id]);
  await q("insert into auth.signup_attempts (user_id, password_hash, name) values ($1, 'h', '홍길동')", [m.id]);
  await q("insert into diagnosis_leads (user_id, name, contact, consent_contact) values ($1, 'n', 'c', true)", [m.id]);
  await q(
    `insert into diagnosis_results (user_id, respondent_name, learning_experience, age_confirmed, version, score_theory, score_reading, score_analysis, score_counseling, score_case_record, score_teaching, total_score, recommended_tier, consent_privacy, sensitive_consent_version, sensitive_consented_at)
     select $1, '이름', (enum_range(null::diagnosis_experience))[1], true, 'v1', 1, 2, 3, 4, 5, 6, 10, (enum_range(null::diagnosis_tier))[1], true, 'sc-v1', now()`,
    [m.id],
  );
  await q("insert into diagnosis_leads (result_id, name, contact, consent_contact) select id, 'n', 'c', true from diagnosis_results where user_id = $1", [m.id]);
  await storage.put(`${m.id}/photo`, Buffer.from('x'), 'image/jpeg');

  expect((await post(m.id, 'delete', { reason: 'other', memo: '  시험용 계정; a=b  ' })).json()).toEqual({ ok: true });
  expect(await exists(m.id)).toBe(false);
  for (const t of ['progress', 'diagnosis_leads', 'diagnosis_results', 'auth.sessions', 'auth.consent_records', 'auth.signup_attempts']) {
    expect((await q(`select count(*)::int c from ${t} where user_id = $1`, [m.id]))[0].c, t).toBe(0);
  }
  expect((await q('select count(*)::int c from diagnosis_leads'))[0].c).toBe(0);
  expect((await q('select count(*)::int c from diagnosis_results'))[0].c).toBe(0);
  expect(storage.objects.size).toBe(0);
  expect(await logs()).toEqual([
    { admin_id: admin.id, target_user_id: m.id, action: '삭제', detail: `reason=other;memo=${encodeURIComponent('시험용 계정; a=b')}`, ip_address: '203.0.113.9' },
  ]);
  expect((await post(m.id, 'delete', { reason: 'spam' })).statusCode).toBe(404);
});

test('삭제한 이메일로 다시 가입할 수 있다', async () => {
  const m = await newUser();
  const email = (await q('select email from auth.users where id = $1', [m.id]))[0].email;
  await post(m.id, 'delete', { reason: 'spam', memo: null });
  await q('insert into auth.users (email) values ($1)', [email]);
});

test.each(['pending', 'approved', 'rejected', 'expired'])('신청 기록(%s)이 있으면 삭제하지 않는다', async (status) => {
  const m = await newUser();
  await q('insert into enrollments (user_id, course_id, status) values ($1, $2, $3)', [m.id, courseId, status]);
  const r = await post(m.id, 'delete', { reason: 'spam' });
  expect([r.statusCode, r.json().error.message]).toEqual([409, 'has_history']);
  expect(await exists(m.id)).toBe(true);
  expect(await logs()).toEqual([]);
});

test('수료 기록이나 관리자로 일한 기록이 있으면 삭제하지 않는다', async () => {
  const a = await newUser();
  await q('insert into certificates (user_id, course_id) values ($1, $2)', [a.id, courseId]);
  const b = await newUser();
  await q("insert into admin_access_logs (admin_id, action) values ($1, '조회')", [b.id]);
  for (const m of [a, b]) {
    expect((await post(m.id, 'delete', { reason: 'spam' })).json().error.message).toBe('has_history');
    expect(await exists(m.id)).toBe(true);
  }
});

test('관리자 계정(본인 포함)은 숨기거나 삭제할 수 없다', async () => {
  const other = await newUser('admin');
  for (const id of [admin.id, other.id]) {
    expect((await post(id, 'delete', { reason: 'spam' })).json().error.message).toBe('target_is_admin');
    expect((await post(id, 'hidden', { hidden: true })).json().error.message).toBe('target_is_admin');
    expect(await exists(id)).toBe(true);
  }
});

test('사유와 메모 검사', async () => {
  const m = await newUser();
  const err = async (body: object) => {
    const r = await post(m.id, 'delete', body);
    return [r.statusCode, r.json().error.field, r.json().error.message];
  };
  expect((await err({})).slice(0, 2)).toEqual([400, 'reason']);
  expect((await err({ reason: 'x' })).slice(0, 2)).toEqual([400, 'reason']);
  expect(await err({ reason: 'other' })).toEqual([400, 'memo', 'memo_required']);
  expect(await err({ reason: 'spam', memo: '가'.repeat(101) })).toEqual([400, 'memo', 'memo_length']);
  expect(await err({ reason: 'spam', memo: '010-1234-5678' })).toEqual([400, 'memo', 'memo_has_pii']);
  for (const reason of ['duplicate', 'member_request']) {
    expect(await err({ reason })).toEqual([400, 'identityChecked', 'not_checked']);
    expect(await err({ reason, identityChecked: false })).toEqual([400, 'identityChecked', 'not_checked']);
  }
  expect((await post(m.id, 'hidden', { hidden: 'yes' })).statusCode).toBe(400);
  expect(await exists(m.id)).toBe(true);
});

test('본인 확인을 마친 회원 요청은 지우고, 확인했다는 표시를 남긴다', async () => {
  const m = await newUser();
  expect((await post(m.id, 'delete', { reason: 'member_request', identityChecked: true })).statusCode).toBe(200);
  expect((await logs()).map((l) => l.detail)).toEqual(['reason=member_request;verified=email']);
});

test('회원을 지워도 이전 접속 기록의 회원 번호가 남는다(자동 정리로 지울 때도 같다)', async () => {
  const a = await newUser();
  const b = await newUser();
  for (const m of [a, b]) await q("insert into admin_access_logs (admin_id, target_user_id, action) values ($1, $2, '조회')", [admin.id, m.id]);
  await post(a.id, 'delete', { reason: 'spam' });
  await q("update auth.users set email_confirmed_at = null where id = $1", [b.id]);
  await q("update profiles set created_at = now() - interval '8 days' where id = $1", [b.id]);
  await q('select public.purge_unverified_signups()');
  expect(await exists(b.id)).toBe(false);
  expect((await logs()).map((l) => [l.target_user_id, l.action])).toEqual([[a.id, '조회'], [b.id, '조회'], [a.id, '삭제']]);
});

test('사진을 못 지우거나 기록을 못 남기면 삭제를 되돌린다', async () => {
  const m = await newUser();
  const remove = storage.remove;
  storage.remove = async () => {
    throw new Error('s3');
  };
  const r1 = await post(m.id, 'delete', { reason: 'spam' });
  storage.remove = remove;
  expect([r1.statusCode, r1.json().error.message]).toEqual([503, 'photo_failed']);
  await q("alter table admin_access_logs add constraint t_block check (action = '조회') not valid");
  const r2 = await post(m.id, 'delete', { reason: 'spam' });
  const r3 = await post(m.id, 'hidden', { hidden: true });
  await q('alter table admin_access_logs drop constraint t_block');
  expect([r2.statusCode, r2.json().error.message]).toEqual([503, 'log_failed']);
  expect([r3.statusCode, r3.json().error.message]).toEqual([503, 'log_failed']);
  expect(await exists(m.id)).toBe(true);
  expect(await hiddenAt(m.id)).toBeNull();
  expect(await logs()).toEqual([]);
});

test('패치는 02-schema.sql과 같고, 두 번 적용해도 숨김 상태가 남는다', async () => {
  const patch = await readFile(path.join(dbDir, 'patches', '2026-12-29-member-hidden.sql'), 'utf8');
  const schema = await readFile(path.join(dbDir, '02-schema.sql'), 'utf8');
  const fn = patch.indexOf('create or replace function');
  for (const line of patch.slice(patch.indexOf('alter table profiles'), fn).split('\n').filter(Boolean)) expect(schema).toContain(line);
  expect(await q("select conname from pg_constraint where conrelid = 'admin_access_logs'::regclass and contype = 'f'")).toEqual([{ conname: 'admin_access_logs_admin_id_fkey' }]);
  expect(schema).toContain(patch.slice(fn).trim());
  const m = await newUser();
  await post(m.id, 'hidden', { hidden: true });
  await q('alter table admin_access_logs add constraint admin_access_logs_target_user_id_fkey foreign key (target_user_id) references profiles(id) on delete set null not valid');
  for (let i = 0; i < 2; i++) await q(`begin; set local role bara_edu_service; ${patch}; commit;`);
  expect(await hiddenAt(m.id)).not.toBeNull();
  expect(await q("select conname from pg_constraint where conrelid = 'admin_access_logs'::regclass and contype = 'f'")).toHaveLength(1);
});

test('삭제: 접수 중인 문의를 기다렸다가 함께 지운다(서로 기다리다 실패하지 않는다)', async () => {
  const a = await newUser();
  const [r] = await q(
    `insert into diagnosis_results (user_id, learning_experience, age_confirmed, version, score_theory, score_reading, score_analysis, score_counseling, score_case_record, score_teaching, total_score, recommended_tier, consent_privacy, sensitive_consent_version, sensitive_consented_at)
     select $1, (enum_range(null::diagnosis_experience))[1], true, 'v1', 1,2,3,4,5,6, 10, (enum_range(null::diagnosis_tier))[1], true, 'sc-v1', now() returning id`,
    [a.id],
  );
  const c = await ctx.adminPool.connect();
  try {
    await c.query('begin');
    await c.query('select 1 from diagnosis_results where id = $1 for share', [r.id]); // submit_diagnosis_lead와 같은 잠금
    const pending = post(a.id, 'delete', { reason: 'spam' });
    await new Promise((ok) => setTimeout(ok, 500));
    await c.query("insert into diagnosis_leads (result_id, user_id, name, contact, consent_contact) values ($1, $2, 'race-lead', 'g', true)", [r.id, a.id]);
    await c.query('commit');
    expect((await pending).statusCode).toBe(200);
    expect(await q("select 1 from diagnosis_leads where name = 'race-lead'")).toEqual([]);
  } finally {
    await c.query('rollback');
    c.release();
  }
});
