import DeleteDiagnosisResultDialog from '@/components/diagnosis/DeleteDiagnosisResultDialog';
import { CARD } from '@/components/mypage/styles';
import { buttonClass, ButtonLink } from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';
import { DIAGNOSIS_TIER_LABELS } from '@/data/diagnosis/config';
import { DELETE_RESULT_COPY, fill } from '@/data/diagnosis/consent-copy';
import { siteConfig } from '@/data/site-config';
import { formatDateOnlyDisplay, toKstDateKey } from '@/lib/kst';
import type { MyDiagnosisResult } from '@/lib/supabase/diagnosis-queries';

// 자가진단 결과(민감정보 동의 철회 = 진단 기록 지우기, 디자인 스펙 D4). 완료·실패 알림은 목록 위에 둔다.
export default function DiagnosisList({
  results,
  deleted,
  deleteError,
}: {
  results: MyDiagnosisResult[];
  deleted: boolean;
  deleteError: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      {deleted && <Notice tone="positive">{DELETE_RESULT_COPY.done}</Notice>}
      {deleteError && <Notice tone="negative">{fill(DELETE_RESULT_COPY.fail, { phone: siteConfig.phone })}</Notice>}
      <section className={CARD}>
        <h2 className="text-title-3 text-ink">자가진단내역</h2>
        {results.length === 0 ? (
          <div className="mt-3 flex flex-col items-start gap-4">
            <p className="text-body text-ink-body">{DELETE_RESULT_COPY.empty}</p>
            <ButtonLink href="/selfcheck">{DELETE_RESULT_COPY.emptyBtn}</ButtonLink>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {results.map((d) => {
              const date = formatDateOnlyDisplay(toKstDateKey(d.createdAt))!;
              return (
                <li key={d.accessToken} className="flex flex-col gap-3 py-5 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="break-keep text-title-4 text-ink">{DIAGNOSIS_TIER_LABELS[d.recommendedTier]}</p>
                    <p className="text-body text-ink-muted">
                      {date} · {Math.round(d.totalScore)}점
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <ButtonLink href={`/selfcheck/result/${d.accessToken}`} variant="secondary" size="md" aria-label={`${date} 결과 보기`}>
                      결과 보기
                    </ButtonLink>
                    <DeleteDiagnosisResultDialog
                      token={d.accessToken}
                      hasLead={d.hasLead}
                      triggerLabel={DELETE_RESULT_COPY.trigger}
                      triggerAriaLabel={fill(DELETE_RESULT_COPY.triggerSr, { date })}
                      triggerClassName={`cursor-pointer ${buttonClass({ variant: 'secondary', size: 'md' })}`}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
