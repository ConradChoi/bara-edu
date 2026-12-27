import { toKstDateKey } from '@/lib/kst';
import type { StatusTone } from '@/components/ui/StatusBadge';
import type { Course, RecruitStatus } from '@/lib/types';

// 강좌의 모집 상태 판정. 규칙: docs/02-design/features/bara-edu-lms.recruit-qualification.md
// 신청의 최종 판단은 API(enrollments.apply)가 같은 조건으로 다시 한다.

export type RecruitState = 'recruiting' | 'preparing-next' | 'preparing-first' | 'closed' | 'full';

export const RECRUIT_LABEL: Record<RecruitState, string> = {
  recruiting: '모집 중',
  'preparing-next': '다음 모집 준비 중',
  'preparing-first': '개강 준비 중',
  closed: '모집 마감',
  full: '정원 마감',
};

export const RECRUIT_TONE: Record<RecruitState, StatusTone> = {
  recruiting: 'positive',
  'preparing-next': 'brand',
  'preparing-first': 'caution',
  closed: 'neutral',
  full: 'negative',
};

// 강좌 목록의 「모집 상태」 고르기(?recruit=)
export const RECRUIT_FILTERS = [
  { key: 'open', label: '모집 중', states: ['recruiting'] },
  { key: 'preparing', label: '준비 중', states: ['preparing-next', 'preparing-first'] },
  { key: 'closed', label: '마감', states: ['closed', 'full'] },
] satisfies { key: string; label: string; states: RecruitState[] }[];

const todayKst = () => toKstDateKey(new Date().toISOString());

// 날짜는 "YYYY-MM-DD"라 문자열로 비교한다. 종료일 당일까지는 모집 중으로 본다.
export function isRecruiting(status: RecruitStatus, endDate: string | null, today = todayKst()): boolean {
  return status === 'open' && (!endDate || endDate >= today);
}

export function getRecruitState(
  course: Pick<Course, 'recruitStatus' | 'startDate' | 'endDate'>,
  isFull: boolean,
  today = todayKst()
): RecruitState {
  if (course.recruitStatus === 'preparing') {
    return course.startDate && course.startDate <= today ? 'preparing-next' : 'preparing-first';
  }
  if (!isRecruiting(course.recruitStatus, course.endDate, today)) return 'closed';
  return isFull ? 'full' : 'recruiting';
}
