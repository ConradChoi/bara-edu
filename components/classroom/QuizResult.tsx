import Notice from '@/components/ui/Notice';

// 합격 기준(60%)은 문서에 정의가 없어 참고 표시용으로 임의 채택한 값 — 수료 조건과 무관하다
// (Q7: 진도 100% + 과제 승인만이 수료 조건).
const PASS_THRESHOLD = 60;

export default function QuizResult({ score, attemptNo }: { score: number; attemptNo: number }) {
  const passed = score >= PASS_THRESHOLD;

  return (
    <Notice tone={passed ? 'positive' : 'caution'}>
      <p className="text-body-strong">
        퀴즈 {attemptNo}번째 응시 · {score}점{passed && ' (합격)'}
      </p>
      {!passed && <p>다시 풀 수 있어요. 몇 번이든 괜찮아요.</p>}
    </Notice>
  );
}
