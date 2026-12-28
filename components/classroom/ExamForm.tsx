import { submitCourseExam } from '@/app/actions/classroom-exam';
import QuestionFieldset from '@/components/ui/QuestionFieldset';
import { FOCUS } from '@/components/ui/Button';
import ChoiceField from '@/components/ui/ChoiceField';
import SubmitButton from '@/components/ui/SubmitButton';
import type { CourseExamQuestionWithOptions } from '@/lib/types';

// F-LRN-7b: 객관식(단일 정답)/주관식(단답형) 응시. 강좌 단위 제출(submitCourseExam)로 연결한다.
// 재응시 횟수 제한은 RPC가 서버에서 강제한다. 주관식은 `answer_${questionId}`에 자유 텍스트를, 객관식은 동일
// name의 라디오 그룹에 option id를 담아 제출한다 — classroom-exam.ts가 questionType별로
// 이 값을 읽어 jsonb 페이로드로 재구성한다.
export default function ExamForm({ courseId, questions }: { courseId: string; questions: CourseExamQuestionWithOptions[] }) {
  return (
    <form action={submitCourseExam.bind(null, courseId)} className="flex flex-col gap-4">
      {questions.map((q, index) => (
        <QuestionFieldset key={q.id} no={index + 1} question={q.question}>
          <input type="hidden" name={`type_${q.id}`} value={q.questionType} />
          {q.questionType === 'short_answer' ? (
            <input
              type="text"
              name={`answer_${q.id}`}
              required
              aria-label={`${index + 1}번 답`}
              placeholder="답을 입력하세요"
              className={`mt-1.5 min-h-[52px] w-full max-w-[460px] rounded-control border border-line-strong bg-white px-4 text-body text-ink placeholder:text-ink-muted ${FOCUS}`}
            />
          ) : (
            q.options.map((option) => (
              <ChoiceField key={option.id} type="radio" name={`answer_${q.id}`} value={option.id} required>
                {option.label}
              </ChoiceField>
            ))
          )}
        </QuestionFieldset>
      ))}
      <SubmitButton pendingLabel="제출하는 중이에요">제출하고 결과 보기</SubmitButton>
    </form>
  );
}
