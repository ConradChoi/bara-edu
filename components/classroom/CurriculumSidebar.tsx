import Link from 'next/link';
import { FOCUS } from '@/components/ui/Button';
import StatusBadge, { type StatusTone } from '@/components/ui/StatusBadge';
import type { CourseExamStatus, CourseMaterial, Lesson } from '@/lib/types';

const EXAM_STATUS: Record<CourseExamStatus, { label: string; tone: StatusTone }> = {
  locked: { label: '잠김', tone: 'neutral' },
  not_ready: { label: '준비 중', tone: 'neutral' },
  available: { label: '응시 가능', tone: 'brand' },
  passed: { label: '합격', tone: 'positive' },
  exhausted: { label: '응시 횟수 소진', tone: 'negative' },
};

const LINK = `text-body text-brand-700 underline underline-offset-4 ${FOCUS}`;

// F-LRN-1: 강의 목록과 완료 표시. 순서에 상관없이 들을 수 있다(Q4 — 잠금 없음).
export default function CurriculumSidebar({
  lessons,
  completedLessonIds,
  courseId,
  currentLessonId,
  materials,
  examStatus,
}: {
  lessons: Lesson[];
  completedLessonIds: Set<string>;
  courseId: string;
  currentLessonId?: string;
  materials: CourseMaterial[];
  // requiresExam=false인 강좌는 null — 섹션 자체를 숨긴다(F-LRN-7).
  examStatus?: CourseExamStatus | null;
}) {
  return (
    <div className="flex flex-col gap-7">
      <nav aria-labelledby="lesson-list">
        <h2 id="lesson-list" className="text-title-4 text-ink">
          강의 목록
        </h2>
        {/* 768px 미만은 머리글에 진도 자리가 없어 여기에 적는다(ClassroomShell). */}
        <p className="mt-1 text-body text-ink-body md:hidden">
          {lessons.length}강 중 {completedLessonIds.size}강 완료
        </p>
        <ol className="mt-2">
          {lessons.map((lesson, index) => {
            const isCompleted = completedLessonIds.has(lesson.id);
            const isCurrent = lesson.id === currentLessonId;
            return (
              <li key={lesson.id} className="border-b border-line last:border-b-0">
                <Link
                  href={`/learn/${courseId}/${lesson.id}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`group flex min-h-12 gap-3.5 rounded-control py-3 text-body ${FOCUS} ${
                    isCurrent ? 'my-1 bg-brand-100 px-3 font-semibold text-ink' : 'text-ink'
                  }`}
                >
                  <span className={`w-8 shrink-0 ${isCurrent ? 'text-brand-700' : 'text-ink-muted'}`}>{index + 1}강</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="break-keep group-hover:text-brand-700">{lesson.title}</span>
                    {(isCurrent || isCompleted) && (
                      <span className="text-small-strong leading-normal">
                        {isCurrent && <span className="text-brand-700">지금 듣는 강의</span>}
                        {isCurrent && isCompleted && <span className="text-brand-700"> · </span>}
                        {isCompleted && <span className="text-positive-strong">학습 완료</span>}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      {materials.length > 0 && (
        <section>
          <h2 className="text-title-4 text-ink">교재</h2>
          <ul className="mt-2 flex flex-col gap-3">
            {materials.map((m) => (
              <li key={m.id} className="break-keep text-body text-ink-body">
                {m.title} ({m.kind === 'main' ? '주교재' : '보조교재'})
                {m.publisher && <span className="text-ink-muted"> · {m.publisher}</span>}
                {m.purchaseUrl && (
                  <a
                    href={m.purchaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${m.title} 구매하기, 새 창에서 열려요`}
                    className={`${LINK} flex min-h-11 w-fit items-center rounded-tag`}
                  >
                    구매하기
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {examStatus && (
        <section>
          <h2 className="text-title-4 text-ink">자격시험</h2>
          <Link
            href={`/learn/${courseId}/exam`}
            aria-current={currentLessonId ? undefined : 'page'}
            className={`mt-1 flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-control text-body-strong text-brand-700 hover:underline ${FOCUS}`}
          >
            시험 보기
            <StatusBadge tone={EXAM_STATUS[examStatus].tone}>{EXAM_STATUS[examStatus].label}</StatusBadge>
          </Link>
        </section>
      )}
    </div>
  );
}
