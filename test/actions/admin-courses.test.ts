import { beforeEach, expect, test, vi } from 'vitest';

let isCertification: boolean;
let saved: Record<string, unknown> | null;

vi.mock('@/lib/supabase/require-admin', () => ({
  requireAdminClient: async () => ({
    from: (table: string) => {
      const b = {
        select: () => b,
        eq: () => b,
        update: (v: Record<string, unknown>) => ((saved = v), b),
        maybeSingle: async () => ({ data: table === 'categories' ? { parent_id: null, depth: 1, is_certification: isCertification } : null, error: null }),
        then: (res: (r: unknown) => unknown) => Promise.resolve({ error: null }).then(res),
      };
      return b;
    },
  }),
}));
vi.mock('@/lib/supabase/admin-queries', () => ({ getCertificateCountsByCourse: vi.fn(), getEnrollmentCountsByCourse: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(`REDIRECT:${to}`); } }));

const { updateCourse } = await import('@/app/actions/admin-courses');

const base = { title: '강좌', slug: 'course', categoryId: 'cat', fee: '480000', seats: '10', status: 'active', recruitStatus: 'open' };
const qual = { hasQualification: 'on', qualificationName: '자격', qualificationType: 'registered', qualificationNumber: '2026-000000', qualificationIssuer: '기관' };
const run = async (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return updateCourse('c1', f).then(() => '', (e: Error) => e.message);
};
const OK = 'REDIRECT:/admin/courses/c1?updated=1';
const BAD = 'REDIRECT:/admin/courses/c1?error=validation';

beforeEach(() => { isCertification = true; saved = null; });

test('자격 정보와 다음 모집 안내를 저장한다', async () => {
  expect(await run({ ...base, ...qual, recruitStatus: 'preparing', nextRecruitNote: ' 3월 예정 ', qualificationIssueFee: '50000' })).toBe(OK);
  expect(saved).toMatchObject({
    recruit_status: 'preparing', next_recruit_note: '3월 예정', qualification_name: '자격', qualification_type: 'registered',
    qualification_number: '2026-000000', qualification_issuer: '기관', qualification_issue_fee: 50000,
  });
});

test('자격 정보가 일부만 있거나 값이 잘못되면 저장하지 않는다', async () => {
  expect(await run({ ...base, ...qual, qualificationNumber: ' ' })).toBe(BAD);
  expect(await run({ ...base, ...qual, qualificationType: 'national' })).toBe(BAD);
  expect(await run({ ...base, ...qual, qualificationIssueFee: '-1' })).toBe(BAD);
  expect(await run({ ...base, ...qual, qualificationIssueFee: '3000000000' })).toBe(BAD);
  expect(await run({ ...base, recruitStatus: 'x' })).toBe(BAD);
  expect(saved).toBeNull();
});

test('체크를 끄거나 자격증 카테고리가 아니면 자격 정보를 비운다', async () => {
  const empty = { qualification_name: null, qualification_type: null, qualification_number: null, qualification_issuer: null, qualification_issue_fee: null };
  expect(await run({ ...base, ...qual, hasQualification: '' })).toBe(OK);
  expect(saved).toMatchObject(empty);
  isCertification = false;
  expect(await run({ ...base, ...qual })).toBe(OK);
  expect(saved).toMatchObject(empty);
});
