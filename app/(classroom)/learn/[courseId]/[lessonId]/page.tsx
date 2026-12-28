import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import AssignmentForm from '@/components/classroom/AssignmentForm';
import CertificateAction from '@/components/classroom/CertificateAction';
import ClassroomAccessNotice from '@/components/classroom/ClassroomAccessNotice';
import ClassroomShell from '@/components/classroom/ClassroomShell';
import CurriculumSidebar from '@/components/classroom/CurriculumSidebar';
import LessonActions from '@/components/classroom/LessonActions';
import LessonPlayer from '@/components/classroom/LessonPlayer';
import QuizForm from '@/components/classroom/QuizForm';
import QuizResult from '@/components/classroom/QuizResult';
import { FOCUS } from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';
import { formatDateOnlyDisplay, toKstDateKey } from '@/lib/kst';
import {
  getCertificateEligibilityForCourse,
  getClassroomAccess,
  getCourseExamState,
  getCourseForClassroom,
  getLatestAssignmentSubmissionsForCourse,
  getLessonsForClassroom,
  getProgressLessonIds,
  getQuizAttemptHistory,
  getQuizForLesson,
} from '@/lib/supabase/classroom-queries';
import { getCourseMaterialsForCourse } from '@/lib/supabase/queries';
import { createClient } from '@/lib/db/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
}): Promise<Metadata> {
  const { courseId } = await params;
  const course = await getCourseForClassroom(courseId);
  return { title: course ? `강의실 | ${course.title}` : '강의실' };
}

const ERROR_MESSAGE: Record<string, string> = {
  failed: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
  'quiz-failed': '퀴즈를 제출하지 못했어요. 다시 시도해 주세요.',
  'assignment-validation': '과제 내용을 입력해 주세요.',
  'certificate-failed': '아직 수료증을 발급받을 수 없어요.',
};

export default async function ClassroomLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string; lessonId: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { courseId, lessonId } = await params;
  const search = await searchParams;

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

  const lessons = await getLessonsForClassroom(courseId);
  const currentLesson = lessons.find((l) => l.id === lessonId);
  if (!currentLesson) notFound();

  const [completedLessonIds, latestAssignments, eligibility, materials, examState] = await Promise.all([
    getProgressLessonIds(user.id, courseId),
    getLatestAssignmentSubmissionsForCourse(user.id, courseId),
    getCertificateEligibilityForCourse(user.id, courseId),
    getCourseMaterialsForCourse(courseId),
    getCourseExamState(user.id, courseId),
  ]);

  const quizQuestions = currentLesson.hasQuiz ? await getQuizForLesson(currentLesson.id) : [];
  const quizAttempts = currentLesson.hasQuiz ? await getQuizAttemptHistory(user.id, currentLesson.id) : [];

  const errorMessage = search.error && ERROR_MESSAGE[search.error];
  const index = lessons.indexOf(currentLesson);
  const done = search.completed
    ? '학습 완료로 표시했어요.'
    : search.assignmentSubmitted
      ? '과제를 냈어요. 검토가 끝나면 결과를 볼 수 있어요.'
      : search.certificateIssued
        ? '수료증이 발급됐어요. 내 강의실의 수료증 메뉴에서 볼 수 있어요.'
        : null;

  return (
    <ClassroomShell
      courseTitle={course.title}
      progress={{ completed: completedLessonIds.size, total: lessons.length }}
      aside={
        <CurriculumSidebar
          lessons={lessons}
          completedLessonIds={completedLessonIds}
          courseId={courseId}
          currentLessonId={currentLesson.id}
          materials={materials}
          examStatus={examState?.status ?? null}
        />
      }
    >
      {(errorMessage || done || search.quizScore) && (
        <div className="flex flex-col gap-3 px-5 py-4 lg:px-0 lg:pb-6 lg:pt-0">
          {errorMessage && <Notice tone="negative">{errorMessage}</Notice>}
          {done && <Notice tone="positive">{done}</Notice>}
          {search.quizScore && <QuizResult score={Number(search.quizScore)} attemptNo={Number(search.quizAttempt ?? 1)} />}
        </div>
      )}

      <LessonPlayer
        title={currentLesson.title}
        lessonMode={currentLesson.lessonMode}
        videoUrl={currentLesson.videoUrl}
        onlineMeetingUrl={currentLesson.onlineMeetingUrl}
        onlineScheduledAt={currentLesson.onlineScheduledAt}
        offlineLocationName={currentLesson.offlineLocationName}
        offlineAddress={currentLesson.offlineAddress}
      />

      <div className="flex flex-col gap-9 px-5 pt-6 lg:px-0 lg:pt-7">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-body-strong text-brand-700">{index + 1}강</p>
            <h1 className="mt-1 break-keep text-title-m2 text-ink lg:text-title-2">{currentLesson.title}</h1>
          </div>
          <LessonActions
            courseId={courseId}
            lessonId={currentLesson.id}
            completed={completedLessonIds.has(currentLesson.id)}
            prevId={lessons[index - 1]?.id}
            nextId={lessons[index + 1]?.id}
          />
        </div>

        {currentLesson.hasQuiz && (
          <section className="flex flex-col gap-4 border-t border-line pt-7">
            <h2 className="text-title-3 text-ink">퀴즈</h2>
            {quizQuestions.length > 0 ? (
              <QuizForm lessonId={currentLesson.id} courseId={courseId} questions={quizQuestions} />
            ) : (
              <p className="text-body text-ink-body">아직 등록된 문제가 없어요.</p>
            )}
            {quizAttempts.length > 0 && (
              <details className="text-body text-ink-body">
                <summary className={`flex min-h-11 w-fit cursor-pointer items-center rounded-tag text-body-strong text-brand-700 ${FOCUS}`}>
                  이전 응시 기록 ({quizAttempts.length}회)
                </summary>
                <ul className="mt-1 flex flex-col gap-1">
                  {quizAttempts.map((a) => (
                    <li key={a.id}>
                      {a.attemptNo}회 · {a.score}점 · {formatDateOnlyDisplay(toKstDateKey(a.submittedAt))}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        )}

        {currentLesson.hasAssignment && (
          <section className="flex flex-col gap-4 border-t border-line pt-7">
            <h2 className="text-title-3 text-ink">과제</h2>
            <AssignmentForm
              lessonId={currentLesson.id}
              courseId={courseId}
              dueAt={currentLesson.assignmentDueAt}
              latest={latestAssignments.get(currentLesson.id) ?? null}
            />
          </section>
        )}

        <section className="flex flex-col gap-3 border-t border-line pt-7">
          <h2 className="text-title-3 text-ink">수료증</h2>
          <CertificateAction courseId={courseId} lessonId={currentLesson.id} eligibility={eligibility} />
        </section>
      </div>
    </ClassroomShell>
  );
}
