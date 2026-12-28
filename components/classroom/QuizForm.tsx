import { submitQuiz } from '@/app/actions/classroom';
import QuestionFieldset from '@/components/ui/QuestionFieldset';
import ChoiceField from '@/components/ui/ChoiceField';
import SubmitButton from '@/components/ui/SubmitButton';
import type { QuizQuestionWithOptions } from '@/lib/types';

// F-LRN-4: 객관식(단일 정답) 응시. 재응시 무제한(Q5)이라 별도 잠금 없이 항상 다시 응시할 수 있게 둔다.
export default function QuizForm({
  lessonId,
  courseId,
  questions,
}: {
  lessonId: string;
  courseId: string;
  questions: QuizQuestionWithOptions[];
}) {
  return (
    <form action={submitQuiz.bind(null, lessonId, courseId)} className="flex flex-col gap-4">
      {questions.map((q, index) => (
        <QuestionFieldset key={q.id} no={index + 1} question={q.question}>
          {q.options.map((option) => (
            <ChoiceField key={option.id} type="radio" name={`answer_${q.id}`} value={option.id} required>
              {option.label}
            </ChoiceField>
          ))}
        </QuestionFieldset>
      ))}
      <SubmitButton pendingLabel="채점하는 중이에요">제출하고 채점 결과 보기</SubmitButton>
    </form>
  );
}
