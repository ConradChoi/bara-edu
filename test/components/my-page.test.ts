import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';

vi.mock('@/app/actions/account', () => ({ changePassword: vi.fn(), deleteContactInfo: vi.fn(), updateContactInfo: vi.fn(), withdraw: vi.fn() }));

import ApplicationList from '@/components/mypage/ApplicationList';
import MyCourses from '@/components/mypage/MyCourses';
import { resolveMyTab } from '@/components/mypage/MyMenu';
import ProfileSection from '@/components/mypage/ProfileSection';
import type { LearningOverview } from '@/lib/learning';
import type { MyEnrollment } from '@/lib/supabase/queries';

const enrollment = (o: Partial<MyEnrollment>): MyEnrollment =>
  ({
    id: 'e1', courseId: 'c1', courseSlug: 'l1', coursePublic: true, courseTitle: '시험 강좌', fee: 660000, status: 'approved',
    paymentDueAt: '2026-12-30T18:00:00Z', createdAt: '2026-12-27T20:00:00Z', rejectionReason: null, ...o,
  }) as MyEnrollment;
const courses = (enrollments: MyEnrollment[], overviews: Record<string, LearningOverview> = {}) =>
  renderToStaticMarkup(createElement(MyCourses, { enrollments, overviews, latestDiagnosis: null }));

test('내 정보: 저장된 주소나 사진이 있을 때만 지우기 버튼이 보인다', () => {
  const html = (address: string | null, hasPhoto: boolean) =>
    renderToStaticMarkup(createElement(ProfileSection, { name: '홍길동', email: 'a@b.kr', phone: null, address, hasPhoto }));
  expect(html('서울', false)).toContain('저장된 주소와 사진을 지울까요?');
  expect(html(null, true)).toContain('주소와 사진 지우기');
  expect(html(null, false)).not.toContain('주소와 사진 지우기');
});

test('예전 메뉴 주소도 맞는 메뉴로 연다', () => {
  expect(resolveMyTab(undefined, false)).toBe('courses');
  expect(resolveMyTab(undefined, true)).toBe('profile'); // 저장·탈퇴 결과 주소에는 tab이 없다
  expect(resolveMyTab('dashboard', false)).toBe('courses');
  expect(resolveMyTab('enrollments', false)).toBe('courses');
  expect(resolveMyTab('edit-info', false)).toBe('profile');
  expect(resolveMyTab('password', false)).toBe('profile');
  expect(resolveMyTab('certificates', true)).toBe('certificates');
  expect(resolveMyTab('constructor', false)).toBe('courses');
});

test('내 강좌: 이어서 듣기는 다음 강의로, 진도는 숫자로도 보인다', () => {
  const html = courses([enrollment({})], { c1: { total: 9, completed: 4, next: { id: 'L5', no: 5, title: '복합도형' }, todos: [] } });
  expect(html).toContain('href="/learn/c1/L5"');
  expect(html).toContain('9강 중 4강을 마쳤어요 (44%)');
  expect(html).toContain('5강 복합도형');
  expect(html).not.toContain('할 일');
});

test('내 강좌: 다 들은 강좌는 따로, 아무것도 없으면 강좌 둘러보기', () => {
  const done = courses([enrollment({})], { c1: { total: 2, completed: 2, next: { id: 'L1', no: 1, title: 'a' }, todos: [] } });
  expect(done).toContain('다 들은 강좌');
  expect(done).not.toContain('이어서 듣기');
  expect(courses([])).toContain('강좌 둘러보기');
});

test('신청 상태 4가지: 이름, 반려 사유, 한국 시간 기한', () => {
  const html = renderToStaticMarkup(
    createElement(ApplicationList, {
      enrollments: [
        enrollment({ id: '1', status: 'pending' }),
        enrollment({ id: '2', status: 'approved' }),
        enrollment({ id: '3', status: 'rejected', rejectionReason: '사진을 알아보기 어려워요' }),
        enrollment({ id: '4', status: 'expired' }),
      ],
    })
  );
  for (const s of ['입금 대기 중', '승인 완료', '반려', '기한 지남', '사유: 사진을 알아보기 어려워요', '2026년 12월 31일 오전 3:00까지', '2026년 12월 28일 신청']) {
    expect(html).toContain(s);
  }
  expect(html).toContain('href="/courses/l1/apply/done"');
});

test('강좌 주소를 읽지 못한 신청에는 깨진 링크를 만들지 않는다', () => {
  const lost = enrollment({ status: 'pending', courseSlug: '', coursePublic: false, courseTitle: '(알 수 없음)' });
  expect(renderToStaticMarkup(createElement(ApplicationList, { enrollments: [lost] }))).not.toContain('/courses/');
  expect(courses([lost])).not.toContain('/courses/');
});

test('공개가 끝난 강좌: 입금 안내는 열리고, 열리지 않는 강좌 상세로는 연결하지 않는다', () => {
  const html = (status: 'pending' | 'rejected' | 'expired') =>
    renderToStaticMarkup(createElement(ApplicationList, { enrollments: [enrollment({ status, coursePublic: false })] }));
  expect(html('pending')).toContain('href="/courses/l1/apply/done"');
  for (const s of ['pending', 'rejected', 'expired'] as const) {
    expect(html(s)).toContain('시험 강좌');
    expect(html(s)).not.toContain('href="/courses/l1"');
  }
});
