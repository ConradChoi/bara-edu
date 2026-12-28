import { markLessonComplete } from '@/app/actions/classroom';
import { ButtonLink } from '@/components/ui/Button';
import SubmitButton from '@/components/ui/SubmitButton';

// F-LRN-3: 자동 완료 아님 — 사용자가 직접 눌러야 기록된다.
// 마친 강의에서는 「다음 강의」가 가장 눈에 띄는 버튼이 된다.
export default function LessonActions({
  courseId,
  lessonId,
  completed,
  prevId,
  nextId,
}: {
  courseId: string;
  lessonId: string;
  completed: boolean;
  prevId?: string;
  nextId?: string;
}) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
      {completed ? (
        <p className="flex min-h-11 items-center rounded-control bg-positive-soft px-5 text-body-strong text-positive-strong sm:min-h-[52px]">학습 완료</p>
      ) : (
        <form action={markLessonComplete.bind(null, lessonId, courseId)}>
          <SubmitButton pendingLabel="표시하는 중이에요">학습 완료로 표시하기</SubmitButton>
        </form>
      )}
      {(prevId || nextId) && (
        <div className="flex gap-2.5 max-sm:*:flex-1">
          {prevId && (
            <ButtonLink href={`/learn/${courseId}/${prevId}`} variant="secondary">
              이전 강의
            </ButtonLink>
          )}
          {nextId && (
            <ButtonLink href={`/learn/${courseId}/${nextId}`} variant={completed ? 'primary' : 'secondary'}>
              다음 강의
            </ButtonLink>
          )}
        </div>
      )}
    </div>
  );
}
