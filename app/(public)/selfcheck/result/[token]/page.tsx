import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { claimDiagnosis } from '@/app/actions/diagnosis';
import ClearSelfcheckDraft from '@/components/diagnosis/ClearSelfcheckDraft';
import DeleteDiagnosisResultDialog from '@/components/diagnosis/DeleteDiagnosisResultDialog';
import LeadForm from '@/components/diagnosis/LeadForm';
import PendingClaimLink from '@/components/diagnosis/PendingClaimLink';
import PrintButton from '@/components/diagnosis/PrintButton';
import { buttonClass, ButtonLink, FOCUS } from '@/components/ui/Button';
import { LogoMark } from '@/components/ui/Logo';
import Notice from '@/components/ui/Notice';
import ProgressBar from '@/components/ui/ProgressBar';
import SubmitButton from '@/components/ui/SubmitButton';
import TextField from '@/components/ui/TextField';
import { phoneHref, siteConfig } from '@/data/site-config';
import { DIAGNOSIS_AREAS, DIAGNOSIS_DISCLAIMER, DIAGNOSIS_TIER_LABELS, RECENT_SUBMIT_COOKIE } from '@/data/diagnosis/config';
import { fill, RESULT_COPY } from '@/data/diagnosis/consent-copy';
import { getDiagnosisDetail, getDiagnosisSummary, getMyDiagnosisResults } from '@/lib/supabase/diagnosis-queries';
import { createClient } from '@/lib/db/server';

export const metadata: Metadata = { title: '진단 결과 | 도형심리 무료 자가진단' };

export default async function DiagnosisResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ claimError?: string; leadSuccess?: string; leadError?: string }>;
}) {
  const { token } = await params;
  const { claimError, leadSuccess, leadError } = await searchParams;

  // 방금 이 토큰을 제출한 바로 그 브라우저인지는 httpOnly 쿠키로만 판단한다 — 쿼리파라미터는
  // 누구나 재현할 수 있어 신뢰할 수 없다. 이 브라우저의 임시 저장 초안을 지울 때만 쓴다.
  const cookieStore = await cookies();
  const isRecentSubmitter = cookieStore.get(RECENT_SUBMIT_COOKIE)?.value === token;

  const summary = await getDiagnosisSummary(token);
  // 없음·90일 파기·탈퇴·셀프 삭제·배포 때 일괄 삭제를 구분하지 않는다(정의서 4.4절, SC-RES-NOTFOUND-*).
  if (!summary) {
    return (
      <div className="mx-auto flex max-w-[560px] flex-col items-center gap-4 px-5 py-16 text-center lg:py-[104px]">
        <h1 className="break-keep text-title-m1 text-ink">{RESULT_COPY.notFoundTitle}</h1>
        <p className="break-keep text-body text-ink-body">{RESULT_COPY.notFoundDesc}</p>
        <ButtonLink href="/selfcheck">{RESULT_COPY.notFoundBtn}</ButtonLink>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const tierLabel = DIAGNOSIS_TIER_LABELS[summary.recommendedTier];
  const isInstructorCandidate = summary.recommendedTier === 'instructor_candidate';

  // 로그인 + 다른 계정에 이미 귀속된 결과 — 상세는 절대 반환/렌더하지 않는다.
  if (user && summary.hasOwner && !summary.isOwnedByCaller) {
    return (
      <ResultShell>
        {isRecentSubmitter && <ClearSelfcheckDraft />}
        <ResultSummaryCard summary={summary} tierLabel={tierLabel} />
        <ResultLinkNotice guest />
        <Notice tone="caution">이 진단 결과는 이미 다른 계정에 연결되어 있어요. 본인의 결과가 맞다면 고객센터로 문의해 주세요.</Notice>
        <Disclaimer />
      </ResultShell>
    );
  }

  // 로그인 + 미귀속 → 늘 진단할 때 적은 연락처를 확인하고 연결한다. 진단한 브라우저여도 자동으로 연결하지 않는다 —
  // 함께 쓰는 기기에서 다음 사람이 로그인·가입하면 앞사람의 결과(민감정보)가 그 계정에 붙기 때문이다.
  const showClaimPrompt = Boolean(user) && !summary.hasOwner;

  const claimNotice =
    claimError === 'locked' ? fill(RESULT_COPY.claimLocked, { phone: siteConfig.phone }) : claimError === 'failed' ? RESULT_COPY.claimFailed : null;

  // 상세는 "본인 소유로 확정된 경우"에만 조회한다 — 그 외(비로그인/미귀속/확인대기)에는 요약만.
  const detail = user && summary.isOwnedByCaller ? await getDiagnosisDetail(token) : null;
  // 소유 회원만 [이 진단 기록 지우기](SC-RES-DEL-BTN). 상담 문의 유무는 내 결과 목록의 has_lead를 쓴다(API 계약 C3).
  // 목록을 못 읽으면 문의 체크를 잘못 빼고 지우게 될 수 있어 버튼을 숨긴다(마이페이지에서 지울 수 있다).
  let deleteTarget: { hasLead: boolean } | null = null;
  if (detail) {
    try {
      const mine = (await getMyDiagnosisResults()).find((r) => r.accessToken === token);
      if (mine) deleteTarget = { hasLead: mine.hasLead };
    } catch {
      deleteTarget = null;
    }
  }

  return (
    <ResultShell>
      {isRecentSubmitter && <ClearSelfcheckDraft />}
      <ResultSummaryCard summary={summary} tierLabel={tierLabel} />
      <ResultLinkNotice guest={!detail} />

      {showClaimPrompt && (
        <section className={`${PANEL} flex flex-col gap-3`}>
          <h2 className="break-keep text-title-4 text-ink">이 진단 결과가 본인 것이 맞나요?</h2>
          <p className="break-keep text-body text-ink-body">내 계정에 연결하면 자세한 결과를 볼 수 있어요. {RESULT_COPY.claimWarn}</p>
          {claimNotice && <Notice tone="negative">{claimNotice}</Notice>}
          <form action={claimDiagnosis.bind(null, token)} className="mt-1 flex max-w-[560px] flex-col gap-5">
            <TextField
              id="claim-contact"
              name="contact"
              label={RESULT_COPY.claimContactLabel}
              help={RESULT_COPY.claimContactHelp}
              error={claimError === 'empty' ? RESULT_COPY.claimEmpty : claimError === 'mismatch' ? fill(RESULT_COPY.claimMismatch, { phone: siteConfig.phone }) : undefined}
              announceError
              required
              maxLength={200}
              autoComplete="off"
            />
            <SubmitButton pendingLabel="연결하는 중이에요">이 결과를 내 계정에 연결하기</SubmitButton>
          </form>
        </section>
      )}

      {detail ? (
        <DetailSection detail={detail} />
      ) : (
        !showClaimPrompt && (
          <section className={`print-hide ${PANEL} flex flex-col gap-3`}>
            <h2 className="break-keep text-title-4 text-ink">자세한 결과도 볼 수 있어요</h2>
            <p className="break-keep text-body text-ink-body">
              로그인하면 영역별 점수와 강점·보완 해석을 보고 PDF로 저장할 수 있어요.
            </p>
            <div className="mt-1 flex flex-col gap-2.5 sm:flex-row">
              <ButtonLink href={`/sign-in?redirect=${encodeURIComponent(`/selfcheck/result/${token}`)}`}>로그인하고 자세히 보기</ButtonLink>
              <PendingClaimLink token={token} className={buttonClass({ variant: 'secondary' })}>
                회원가입
              </PendingClaimLink>
            </div>
          </section>
        )
      )}

      {isInstructorCandidate && (
        <div className="print-hide">
          <LeadForm token={token} prefillName={detail?.respondentName} leadSuccess={leadSuccess === '1'} leadError={leadError} />
        </div>
      )}

      <Disclaimer />

      <div className="print-hide flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        {detail && <PrintButton />}
        <a href={phoneHref} className={buttonClass({ variant: 'secondary' })}>
          전화로 물어보기
        </a>
        {detail && (
          <ButtonLink href="/my?tab=diagnosis" variant="secondary">
            내 강의실에서 다시 보기
          </ButtonLink>
        )}
      </div>

      {deleteTarget && (
        <div className="print-hide">
          <DeleteDiagnosisResultDialog
            token={token}
            hasLead={deleteTarget.hasLead}
            triggerLabel={RESULT_COPY.deleteBtn}
            triggerClassName={`inline-flex min-h-11 cursor-pointer items-center rounded-tag text-body-strong text-brand-700 hover:underline ${FOCUS}`}
          />
        </div>
      )}
    </ResultShell>
  );
}

const PANEL = 'rounded-panel border border-line bg-white p-5 lg:p-9';

function ResultShell({ children }: { children: ReactNode }) {
  return (
    <div className="bg-surface-subtle print:bg-white">
      <div className="mx-auto flex max-w-[1000px] flex-col gap-4 px-5 pb-12 pt-8 lg:gap-6 lg:pb-[104px] lg:pt-14">
        <h1 className="text-title-m1 text-ink lg:text-title-1">진단 결과</h1>
        {children}
      </div>
    </div>
  );
}

// 비임상·비자격판정 고지. 인쇄에도 남긴다.
function Disclaimer() {
  return <p className="break-keep text-body text-ink-body">{DIAGNOSIS_DISCLAIMER}</p>;
}

// 결과 링크 공개 범위 고지(제23조 제3항, 대표 결정 4, 디자인 스펙 D3). 놓치지 않게 추천 과정 바로 아래에 둔다. 인쇄 제외.
// 비로그인·소유자가 아닌 열람자에게는 지우는 방법도 알린다(개인정보 점검 R-3, SC-RES-GUEST-DELETE-HELP).
function ResultLinkNotice({ guest }: { guest: boolean }) {
  return (
    <div className="print-hide flex flex-col gap-2 break-keep rounded-card border border-brand-200 bg-brand-50 px-5 py-4 text-body text-ink">
      <p>{RESULT_COPY.linkNotice}</p>
      {guest && <p>{fill(RESULT_COPY.guestDeleteHelp, { phone: siteConfig.phone, email: siteConfig.email })}</p>}
    </div>
  );
}

function ResultSummaryCard({
  summary,
  tierLabel,
}: {
  summary: NonNullable<Awaited<ReturnType<typeof getDiagnosisSummary>>>;
  tierLabel: string;
}) {
  return (
    <section className={`${PANEL} flex items-stretch gap-8`}>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <p className="text-body-strong text-brand-700">추천 과정</p>
        <h2 className="break-keep text-title-m2 text-ink lg:text-title-2">{summary.courseTitle ?? tierLabel}</h2>
        {summary.courseTitle && <p className="break-keep text-body-lg text-ink-body">{tierLabel}</p>}
        <p className="flex items-baseline gap-2">
          <span className="text-title-m1 text-brand-700">{Math.round(summary.totalScore)}</span>
          <span className="text-body text-ink-muted">/ 100점</span>
        </p>
        <div className="print-hide mt-1 flex w-full flex-col sm:w-auto">
          {summary.courseSlug ? (
            <ButtonLink href={`/courses/${summary.courseSlug}`}>{summary.ctaLabel ?? '과정 자세히 보기'}</ButtonLink>
          ) : (
            <ButtonLink href="/guide#contact">문의하기</ButtonLink>
          )}
        </div>
      </div>
      {/* 강좌 사진 등록 기능이 생기기 전까지 로고 무늬를 둔다. */}
      <div aria-hidden="true" className="print-hide relative hidden min-h-[200px] w-[296px] shrink-0 overflow-hidden rounded-card bg-brand-100 md:block">
        <LogoMark className="absolute -bottom-10 -right-8 h-[200px] w-[200px] overflow-visible text-brand-700 opacity-15" />
      </div>
    </section>
  );
}

function DetailSection({ detail }: { detail: NonNullable<Awaited<ReturnType<typeof getDiagnosisDetail>>> }) {
  const areaOf = (dbKey: string) => DIAGNOSIS_AREAS.find((a) => a.dbKey === dbKey);
  const cards = [
    ...detail.strengthAreas.map((key) => ({ kind: '강점', color: 'text-positive-strong', area: areaOf(key), copy: areaOf(key)?.strengthCopy })),
    ...detail.improvementAreas.map((key) => ({ kind: '보완', color: 'text-caution-strong', area: areaOf(key), copy: areaOf(key)?.improvementCopy })),
  ].filter((c) => c.area);

  return (
    <>
      <section className={PANEL}>
        <h2 className="text-title-4 text-ink lg:text-title-3">6영역 점수</h2>
        <dl className="mt-4 flex flex-col gap-4 lg:gap-5">
          {DIAGNOSIS_AREAS.map((area) => (
            <div key={area.code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[190px_minmax(0,1fr)_64px] sm:gap-x-6">
              <dt className="text-body-strong text-ink">{area.name}</dt>
              <dd className="text-right text-body text-ink-body sm:order-last">{detail[area.scoreColumn]}점</dd>
              <dd aria-hidden="true" className="max-sm:col-span-2">
                <ProgressBar value={detail[area.scoreColumn]} />
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {cards.length > 0 ? (
        <ul className="grid gap-4 md:grid-cols-2 lg:gap-6">
          {cards.map(({ kind, color, area, copy }) => (
            <li key={kind + area!.code} className="flex flex-col gap-1 rounded-panel border border-line bg-white p-5 lg:p-7">
              <p className={`text-body-strong ${color}`}>{kind}</p>
              <h3 className="break-keep text-title-4 text-ink">{area!.name}</h3>
              <p className="break-keep text-body text-ink-body">{copy}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body text-ink-body">전 영역이 고르게 나타납니다.</p>
      )}
    </>
  );
}
