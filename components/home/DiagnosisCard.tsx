import { ButtonLink } from '@/components/ui/Button';

// 자가진단 진입점(F-DIAG-2). PC는 첫 화면 오른쪽, 모바일은 강좌 아래에 둔다.
export default function DiagnosisCard() {
  return (
    <div className="flex flex-1 flex-col justify-between gap-5 rounded-panel bg-brand-700 p-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-title-3 text-white">도형심리 무료 자가진단</h2>
        <p className="break-keep text-body text-brand-100">30문항으로 알맞은 학습 단계를 찾아보세요. 약 5분 걸려요.</p>
      </div>
      <ButtonLink href="/selfcheck" variant="secondary" full>
        진단 시작하기
      </ButtonLink>
    </div>
  );
}
