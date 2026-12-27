import Link from 'next/link';
import { FOCUS } from '@/components/ui/Button';
import { LogoMark } from '@/components/ui/Logo';
import StatusBadge from '@/components/ui/StatusBadge';
import { getRecruitState, RECRUIT_LABEL, RECRUIT_TONE } from '@/lib/recruit';
import type { Course } from '@/lib/types';

// 강좌 카드. 768px 미만은 그림이 왼쪽에 오는 가로형, 이상은 세로형이다.
// 강좌 사진 등록 기능이 생기기 전까지 그림 자리에는 분야 이름을 넣는다(renewal-2-courses.md).
export default function CourseCard({
  course,
  categoryName,
  topCategoryName,
  isFull,
  lessonCount,
  titleAs: Title = 'h2',
}: {
  course: Course;
  categoryName?: string;
  topCategoryName?: string; // 그림 자리용. 하위 분야 이름은 길어서 좁은 그림에 들어가지 않는다
  isFull: boolean;
  lessonCount?: number;
  titleAs?: 'h2' | 'h3';
}) {
  const state = getRecruitState(course, isFull);
  const facts = [
    lessonCount ? `${lessonCount}강` : null,
    course.totalHours != null ? `${course.totalHours}시간` : null,
    `정원 ${course.seats}명`,
  ].filter(Boolean);

  return (
    <Link href={`/courses/${course.slug}`} className={`group flex gap-3.5 rounded-card md:flex-col md:gap-[18px] ${FOCUS}`}>
      <span
        aria-hidden="true"
        className="relative flex h-[104px] w-[104px] shrink-0 items-end overflow-hidden rounded-control bg-brand-100 p-2.5 text-small-strong text-brand-700 transition-colors group-hover:bg-brand-200/60 min-[360px]:w-[124px] md:h-[232px] md:w-full md:rounded-card md:p-6 md:text-title-3"
      >
        <LogoMark className="absolute overflow-visible -right-4 -top-4 h-[76px] w-[76px] opacity-15 md:-right-8 md:-top-8 md:h-[190px] md:w-[190px]" />
        <span className="relative line-clamp-2 break-keep">{topCategoryName ?? categoryName}</span>
      </span>
      <div className="flex min-w-0 flex-col items-start gap-[3px] md:gap-1.5">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <StatusBadge tone={RECRUIT_TONE[state]}>{RECRUIT_LABEL[state]}</StatusBadge>
          {categoryName && <span className="text-body text-ink-muted max-md:sr-only">{categoryName}</span>}
          {course.governmentSupport && <StatusBadge tone="neutral">정부지원</StatusBadge>}
        </span>
        <Title className="break-keep text-title-4 text-ink group-hover:text-brand-700 md:text-title-3">{course.title}</Title>
        <span className="text-small text-ink-muted md:text-body">{facts.join(' · ')}</span>
        {state !== 'recruiting' && course.nextRecruitNote && (
          <span className="text-small text-ink-body">다음 모집: {course.nextRecruitNote}</span>
        )}
        <span className="text-title-4 text-ink md:text-[20px]">{course.fee.toLocaleString('ko-KR')}원</span>
      </div>
    </Link>
  );
}
