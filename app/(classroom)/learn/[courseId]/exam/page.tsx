import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound, redirect } from 'next/navigation';
import ClassroomAccessNotice from '@/components/classroom/ClassroomAccessNotice';
import ClassroomShell from '@/components/classroom/ClassroomShell';
import CurriculumSidebar from '@/components/classroom/CurriculumSidebar';
import ExamForm from '@/components/classroom/ExamForm';
import { buttonClass, ButtonLink } from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';
import { phoneHref, siteConfig } from '@/data/site-config';
import { formatKstDateTime } from '@/lib/kst';
import {
  getClassroomAccess,
  getCourseExamQuestions,
  getCourseExamState,
  getCourseForClassroom,
  getLessonsForClassroom,
  getProgressLessonIds,
} from '@/lib/supabase/classroom-queries';
import { getCourseMaterialsForCourse } from '@/lib/supabase/queries';
import { createClient } from '@/lib/db/server';

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }): Promise<Metadata> {
  const { courseId } = await params;
  const course = await getCourseForClassroom(courseId);
  return { title: course ? `자격시험 | ${course.title}` : '자격시험' };
}

const ERROR_MESSAGE: Record<string, string> = {
  'exam-failed': '제출하지 못했어요. 다시 시도해 주세요.',
};

export default async function CourseExamPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { courseId } = await params;
  const { error } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/sign-in');

  const course = await getCourseForClassroom(courseId);
  if (!course) notFound();

  const access = await getClassroomAccess(user.id, courseId);
  if (!access.allowed) {
    return <ClassroomAccessNotice courseTitle={course.title} reason={access.reason} />;
  }

  // 사이드바에 진입 링크 자체가 requiresExam=true인 강좌에서만 생기므로, 정상 경로로는
  // false인 강좌의 이 URL에 도달할 수 없다 — 직접 접근 시 404.
  if (!course.requiresExam) notFound();

  const [lessons, completedLessonIds, materials, examState] = await Promise.all([
    getLessonsForClassroom(courseId),
    getProgressLessonIds(user.id, courseId),
    getCourseMaterialsForCourse(courseId),
    getCourseExamState(user.id, courseId),
  ]);
  if (!examState) notFound();

  const questions = examState.status === 'available' ? await getCourseExamQuestions(courseId) : [];
  const errorMessage = error && ERROR_MESSAGE[error];

  return (
    <ClassroomShell
      courseTitle={course.title}
      progress={{ completed: completedLessonIds.size, total: lessons.length }}
      aside={
        <CurriculumSidebar
          lessons={lessons}
          completedLessonIds={completedLessonIds}
          courseId={courseId}
          materials={materials}
          examStatus={examState.status}
        />
      }
    >
      <div className="flex flex-col gap-5 px-5 pt-6 lg:px-0 lg:pt-0">
        <h1 className="text-title-m1 text-ink lg:text-title-1">자격시험</h1>

        {errorMessage && <Notice tone="negative">{errorMessage}</Notice>}

        {examState.status === 'locked' && (
          <Panel title="모든 강의와 과제를 마치면 응시할 수 있어요">
            <p>
              강의 {examState.totalLessons}강 중 {examState.completedLessons}강 완료
            </p>
            {examState.pendingAssignmentLessonTitles.length > 0 && (
              <p>승인이 필요한 과제: {examState.pendingAssignmentLessonTitles.join(', ')}</p>
            )}
          </Panel>
        )}

        {examState.status === 'not_ready' && (
          <Panel title="시험을 준비하고 있어요">
            <p>문항이 등록되면 응시할 수 있어요. 잠시만 기다려 주세요.</p>
          </Panel>
        )}

        {examState.status === 'available' && (
          <>
            <p className="break-keep text-body text-ink-body">
              합격 기준 {examState.examPassScore}%
              {examState.remainingAttempts !== null && ` · 남은 응시 횟수 ${examState.remainingAttempts}회`}
              {examState.lastScore !== null && ` · 지난 응시 ${examState.lastScore}점 (불합격)`}
            </p>
            {questions.length > 0 ? (
              <ExamForm courseId={courseId} questions={questions} />
            ) : (
              <p className="text-body text-ink-body">문항을 불러오지 못했어요. 새로고침 후 다시 시도해 주세요.</p>
            )}
          </>
        )}

        {examState.status === 'passed' && (
          <Panel title="합격했어요">
            <p>
              {examState.passedScore}점{examState.passedAt && ` · ${formatKstDateTime(examState.passedAt)}`}
            </p>
            <div className="mt-3 flex flex-col sm:flex-row">
              <ButtonLink href={lessons[0] ? `/learn/${courseId}/${lessons[0].id}` : '/my'}>강의실에서 수료증 확인하기</ButtonLink>
            </div>
          </Panel>
        )}

        {examState.status === 'exhausted' && (
          <Panel title="재응시 횟수를 모두 사용했어요">
            <p>
              최근 점수 {examState.lastScore}점 · 합격 기준 {examState.examPassScore}%
            </p>
            <p>담당자에게 문의하면 재응시 기회를 다시 받을 수 있어요.</p>
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
              <a href={phoneHref} className={buttonClass()}>
                전화 문의 {siteConfig.phone}
              </a>
              <a href={`mailto:${siteConfig.email}`} className={buttonClass({ variant: 'secondary' })}>
                이메일 문의
              </a>
            </div>
          </Panel>
        )}
      </div>
    </ClassroomShell>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5 break-keep rounded-panel border border-line bg-white p-5 text-body text-ink-body lg:p-7">
      <h2 className="text-title-4 text-ink">{title}</h2>
      {children}
    </section>
  );
}
