import { createElement, type ReactElement } from 'react';
import { beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// 수강 신청·신청 완료 화면(renewal-4-apply-auth.md)
const q = vi.hoisted(() => ({
  getActiveCategoryTree: vi.fn(),
  getApprovedSeatsTaken: vi.fn(),
  getBankAccounts: vi.fn(),
  getCourseBySlug: vi.fn(),
  getLessonCounts: vi.fn(),
  getMyContactInfo: vi.fn(),
  getMyEnrollmentForCourse: vi.fn(),
}));
const h = vi.hoisted(() => ({ user: null as { id: string } | null, refund: true }));
vi.mock('@/lib/supabase/queries', () => q);
const getMyCourses = vi.hoisted(() => vi.fn());
vi.mock('@/lib/db/courses', () => ({ getMyCourses }));
vi.mock('@/lib/refund-policy', () => ({ hasRefundPolicy: async () => h.refund }));
vi.mock('@/app/actions/enrollment', () => ({ applyToCourse: vi.fn() }));
vi.mock('@/components/enrollment/BankAccountList', () => ({ default: () => 'BANK' }));
vi.mock('@/lib/db/server', () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: h.user } }) } }) }));
vi.mock('next/navigation', () => ({
  notFound: () => { throw new Error('NOT_FOUND'); },
  redirect: (to: string) => { throw new Error(`REDIRECT:${to}`); },
}));

import ApplyPage from '@/app/(public)/courses/[slug]/apply/page';
import { ApplyAddressField, ApplyPhotoField, ApplyStateContext } from '@/components/enrollment/ApplyForm';
import DonePage from '@/app/(public)/courses/[slug]/apply/done/page';

const course = {
  id: 'c1', slug: 's1', title: '시험 강좌', categoryId: 'a1', fee: 480000, seats: 10, totalHours: 36, status: 'active',
  recruitStatus: 'open', endDate: null, requiresCertificateInfo: true,
};
const params = Promise.resolve({ slug: 's1' });
const apply = async () => renderToStaticMarkup((await ApplyPage({ params })) as ReactElement);
const done = async () => renderToStaticMarkup((await DonePage({ params })) as ReactElement);

beforeEach(() => {
  h.user = { id: 'u1' };
  h.refund = true;
  getMyCourses.mockResolvedValue([]);
  q.getActiveCategoryTree.mockResolvedValue([{ id: 'a', name: '자격증', parentId: null }, { id: 'a1', name: '하위 분야', parentId: 'a' }]);
  q.getApprovedSeatsTaken.mockResolvedValue({});
  q.getCourseBySlug.mockResolvedValue(course);
  q.getLessonCounts.mockResolvedValue({ c1: 9 });
  q.getMyContactInfo.mockResolvedValue({ address: null, hasPhoto: false });
  q.getMyEnrollmentForCourse.mockResolvedValue(null);
});

test('신청 화면: 강좌, 금액, 주소·사진, 필수 동의 두 개. 정해지지 않은 카드 결제는 없다', async () => {
  const html = await apply();
  for (const t of ['시험 강좌', '9강 · 36시간', '480,000원', '무통장입금', '신청해도 바로 결제되지 않아요.', '>자격증</span>']) expect(html).toContain(t);
  expect(html).toContain('name="address"');
  expect(html).toMatch(/<input[^>]*type="file"[^>]*required/);
  expect(html.match(/<input[^>]*type="checkbox"/g)).toHaveLength(2);
  expect(html).toContain('href="/legal/refund-policy"');
  expect(html).toContain('aria-describedby="privacy-consent"');
  for (const t of ['받는 정보', '주소, 사진 1장', '쓰는 곳', '보관 기간', '회원 탈퇴 때까지', '거부할 권리']) expect(html).toContain(t);
  expect(html).not.toMatch(/카드|간편결제|BANK/);
});

test('자격증 정보가 필요 없는 강좌는 주소·사진 칸이 없고, 환불정책이 없으면 이용약관만 적는다', async () => {
  q.getCourseBySlug.mockResolvedValue({ ...course, requiresCertificateInfo: false });
  h.refund = false;
  const html = await apply();
  expect(html).not.toMatch(/name="address"|name="photo"|refund-policy/);
  expect(html).toContain('이용약관</a>에 동의해요 (필수)');
  // 동의 안내에도 받지 않는 정보를 적지 않는다
  expect(html).toContain('수강 신청 정보(강좌');
  expect(html).not.toMatch(/주소|사진/);
});

test('등록한 사진이 있으면 다시 고르지 않아도 된다', async () => {
  q.getMyContactInfo.mockResolvedValue({ address: '서울', hasPhoto: true });
  const html = await apply();
  expect(html).toContain('등록한 사진이 있어요');
  expect(html).not.toMatch(/<input[^>]*type="file"[^>]*required/);
});

test('오류는 해당 칸에 보인다', () => {
  const html = (error: 'address-required' | 'photo-too-large' | 'conflict') =>
    renderToStaticMarkup(
      createElement(ApplyStateContext, { value: { error } }, createElement(ApplyAddressField, { initial: '' }), createElement(ApplyPhotoField, { hasPhoto: false })),
    );
  expect(html('address-required')).toContain('주소를 입력해 주세요');
  expect(html('photo-too-large')).toContain('5MB까지만');
  expect(html('conflict')).not.toContain('aria-invalid');
});

test('신청 화면: 비로그인은 로그인으로, 신청 중·모집 아님은 강좌 상세로', async () => {
  h.user = null;
  await expect(apply()).rejects.toThrow('REDIRECT:/sign-in?redirect=/courses/s1/apply');
  h.user = { id: 'u1' };
  q.getMyEnrollmentForCourse.mockResolvedValue({ status: 'pending' });
  await expect(apply()).rejects.toThrow('REDIRECT:/courses/s1');
  q.getMyEnrollmentForCourse.mockResolvedValue(null);
  q.getCourseBySlug.mockResolvedValue({ ...course, recruitStatus: 'closed' });
  await expect(apply()).rejects.toThrow('REDIRECT:/courses/s1');
});

test('신청 완료: 금액·저장된 기한·계좌·다음 순서', async () => {
  q.getMyEnrollmentForCourse.mockResolvedValue({ status: 'pending', paymentDueAt: '2026-12-30T18:00:00Z' });
  const html = await done();
  for (const t of ['신청했어요', '480,000원', '2026년 12월 31일 오전 3:00까지', 'BANK', '운영자가 입금을 확인하고 승인해요.']) expect(html).toContain(t);
  expect(html).toContain('href="/my?tab=applications"');
});

test('신청 완료: 입금 대기 중인 본인에게만 보인다', async () => {
  for (const e of [null, { status: 'approved' }, { status: 'expired' }, { status: 'rejected' }]) {
    q.getMyEnrollmentForCourse.mockResolvedValue(e);
    await expect(done()).rejects.toThrow('REDIRECT:/courses/s1');
  }
  h.user = null;
  await expect(done()).rejects.toThrow('REDIRECT:/sign-in?redirect=/courses/s1/apply/done');
});

test('신청 완료: 공개가 끝난 강좌도 신청한 본인에게는 입금 안내가 보이고, 대기 중이 아니면 신청 내역으로 간다', async () => {
  q.getCourseBySlug.mockResolvedValue(null);
  await expect(done()).rejects.toThrow('NOT_FOUND');
  getMyCourses.mockResolvedValue([{ id: 'c1', slug: 's1', title: '닫힌 강좌', fee: 480000 }]);
  q.getMyEnrollmentForCourse.mockResolvedValue({ status: 'pending', paymentDueAt: '2026-12-30T18:00:00Z' });
  const html = await done();
  for (const t of ['닫힌 강좌', '480,000원', 'BANK']) expect(html).toContain(t);
  q.getMyEnrollmentForCourse.mockResolvedValue({ status: 'expired' });
  await expect(done()).rejects.toThrow('REDIRECT:/my?tab=applications');
});
