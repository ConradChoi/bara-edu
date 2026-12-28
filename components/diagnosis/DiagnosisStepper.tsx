'use client';

import { useEffect, useRef, useState } from 'react';
import { submitDiagnosis } from '@/app/actions/diagnosis';
import BoldText from '@/components/diagnosis/BoldText';
import { buildDraft, DRAFT_KEY, isSubmitSuccessRedirect, LEGACY_DRAFT_KEYS, parseDraft, RESTORE_PAGE, type DraftShape } from '@/components/diagnosis/selfcheck-draft';
import { Button, buttonClass, ButtonLink, FOCUS } from '@/components/ui/Button';
import ChoiceField from '@/components/ui/ChoiceField';
import { DIALOG, DIALOG_PANEL } from '@/components/ui/dialog-look';
import Notice from '@/components/ui/Notice';
import ProgressBar from '@/components/ui/ProgressBar';
import QuestionFieldset from '@/components/ui/QuestionFieldset';
import TextField from '@/components/ui/TextField';
import { DIAGNOSIS_QUESTIONS } from '@/data/diagnosis/questions';
import { DIAGNOSIS_AREAS, DIAGNOSIS_SCALE_LABELS, DIAGNOSIS_VERSION } from '@/data/diagnosis/config';
import { CURRENT_SENSITIVE_CONSENT_VERSION, SENSITIVE_CONSENT_VERSIONS } from '@/data/diagnosis/consent';
import {
  AGE_CONFIRM_COPY,
  DRAFT_RESTORE_COPY,
  fill,
  OUTDATED_ERROR_COPY,
  PRIVACY_CONSENT_COPY,
  SENSITIVE_REFUSAL_COPY,
  SUBMIT_ERROR_COPY,
  type SubmitErrorCode,
} from '@/data/diagnosis/consent-copy';
import { phoneHref, siteConfig } from '@/data/site-config';

// 30문항 스테퍼(F-DIAG-3/4/5). ConfirmDialog/FormDialog와 동일한 이유로 예외적으로
// 클라이언트 컴포넌트다 — 페이지 이동·임시저장이라는 클라이언트 상태가 꼭 필요한 화면
// (flows.md 1.3절 "구현 방식 메모" 참고). 모든 입력을 하나의 <form> 안에 계속 마운트해두고
// (`hidden`으로 페이지만 전환) 마지막 페이지에서만 실제 제출이 일어나게 한다 — hidden
// 엘리먼트도 FormData에는 포함되므로 페이지별로 별도 폼을 둘 필요가 없다.
//
// 1페이지 동의 영역(민감정보 별도 동의, bara-edu-lms.diagnosis-sensitive-consent.md 디자인 스펙 D1~D7):
//  ① 개인정보 수집·이용 상자 → ② 민감정보 처리 상자(sc-v1 원문, data/diagnosis/consent.ts) → ③ 만 14세 확인.
//  세 체크 모두 기본 미체크, "모두 동의" 없음, 초안에서 복원하지 않음(selfcheck-draft.ts). 고지 4항목은 접지 않는다.

const TOTAL_PAGES = 1 + DIAGNOSIS_AREAS.length; // 기본정보 1 + 영역 6
const SENSITIVE = SENSITIVE_CONSENT_VERSIONS[CURRENT_SENSITIVE_CONSENT_VERSION].text;
// 1페이지 오류 칸의 화면 순서(첫 오류로 포커스를 옮길 때 쓴다).
const PANEL = 'rounded-panel border border-line bg-white p-5 lg:p-7';
const EXPERIENCES = [
  { value: 'none', label: '처음' },
  { value: 'past_course', label: '과거 수강' },
  { value: 'certified', label: '자격 보유' },
  { value: 'active_use', label: '현재 활용' },
];
const PAGE0_ORDER = ['name', 'phone', 'email', 'learningExperience', 'consentPrivacy', 'consentSensitive', 'ageConfirmed'];

export default function DiagnosisStepper({
  defaultName,
  defaultPhone,
  defaultEmail,
  serverError,
  serverConsent,
}: {
  defaultName?: string;
  defaultPhone?: string;
  defaultEmail?: string;
  // /selfcheck/start?error= 코드와 consent-required의 대상 체크박스(API 계약 C1 reason)
  serverError?: SubmitErrorCode;
  serverConsent?: 'privacy' | 'sensitive';
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const restoreDialogRef = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(0);
  // 서버가 동의 없음(consent-required)으로 돌려보냈으면 그 체크박스의 오류·거부 안내를 바로 보인다.
  const [errorFields, setErrorFields] = useState<Set<string>>(() =>
    serverError === 'consent-required' ? new Set([serverConsent === 'privacy' ? 'consentPrivacy' : 'consentSensitive']) : new Set(),
  );
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const pendingDraftRef = useRef<DraftShape | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  // 첫 오류 칸으로 스크롤·포커스. 페이지 전환(hidden 해제)이 렌더된 뒤에 옮기려고 상태로 둔다(n은 같은 칸 재요청용).
  const [focusTarget, setFocusTarget] = useState<{ name: string; n: number } | null>(null);
  // 쪽을 옮기면 제목으로 초점을 옮긴다(0은 처음 열었을 때: 옮기지 않음).
  const [headingMove, setHeadingMove] = useState(0);
  // 답한 문항 수("30문항 중 n문항")용 — uncontrolled input이라 값 자체는 React state로 미러링하지
  // 않지만, "몇 개 응답했는지" 개수만 onChange 시점에 다시 세어 state로 반영한다(렌더 중
  // ref를 직접 읽지 않기 위해 — react-hooks/refs 규칙).
  const [answeredCount, setAnsweredCount] = useState(0);

  // 마운트 시 저장된 draft가 있으면 복원 여부를 묻는다(F-DIAG-5). 옛 키(v1)는 읽지 않고 지운다(4.2절).
  useEffect(() => {
    let draft: DraftShape | null = null;
    try {
      for (const key of LEGACY_DRAFT_KEYS) window.localStorage.removeItem(key);
      const raw = window.localStorage.getItem(DRAFT_KEY);
      draft = parseDraft(raw, DIAGNOSIS_VERSION, Date.now());
      if (raw && !draft) window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // localStorage 접근 불가 — 그냥 빈 폼으로 시작.
    }
    if (draft) {
      pendingDraftRef.current = draft;
      // localStorage(외부 시스템)를 마운트 시 1회 읽어 그 결과로 다이얼로그 표시 여부를
      // 정하는 것뿐이라 실제로 계단식 렌더를 유발하지 않는다 — 렌더 중 계산 불가능한
      // 진짜 외부 상태 동기화 사례(React 공식 문서의 useEffect 권장 용례).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowRestoreDialog(true);
      setHasDraft(true);
    } else if (serverError === 'consent-required') {
      setFocusTarget({ name: serverConsent === 'privacy' ? 'consentPrivacy' : 'consentSensitive', n: 0 });
    }
  }, [serverError, serverConsent]);

  useEffect(() => {
    if (!focusTarget) return;
    const form = formRef.current;
    const container = document.querySelector(`[data-field="${focusTarget.name}"]`);
    container?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const el = form?.elements.namedItem(focusTarget.name);
    const input = el instanceof RadioNodeList ? el[0] : el;
    if (input instanceof HTMLElement) input.focus({ preventScroll: true });
  }, [focusTarget]);

  useEffect(() => {
    if (headingMove === 0) return;
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [headingMove]);

  useEffect(() => {
    // showModal이 뒤쪽 화면을 막고 초점을 창 안에 가둔다. 시험 환경(jsdom)에는 이 함수가 없다.
    // 초점은 제목에 둔다 — 첫 버튼(새로 시작하기)에 가면 Enter 한 번에 저장한 답이 지워진다.
    if (!showRestoreDialog) return;
    restoreDialogRef.current?.showModal?.();
    restoreDialogRef.current?.querySelector('h2')?.focus();
  }, [showRestoreDialog]);

  function countAnswered(form: HTMLFormElement): number {
    let count = 0;
    for (const q of DIAGNOSIS_QUESTIONS) {
      const el = form.elements.namedItem(q.code);
      if (el instanceof RadioNodeList && el.value) count++;
    }
    return count;
  }

  // 입력값과 응답만 되살린다. 동의 칸은 parseDraft가 이미 빼 두었고, 페이지는 항상 1페이지(동의부터 다시).
  function applyDraft(draft: DraftShape) {
    const form = formRef.current;
    if (!form) return;
    for (const [name, value] of Object.entries(draft.fields)) {
      const el = form.elements.namedItem(name);
      if (!el) continue;
      if (el instanceof RadioNodeList) {
        for (const radio of Array.from(el)) {
          if (radio instanceof HTMLInputElement && radio.value === value) radio.checked = true;
        }
      } else if (el instanceof HTMLInputElement && el.type !== 'checkbox' && el.type !== 'hidden') {
        el.value = value;
      }
    }
    setAnsweredCount(countAnswered(form));
    setPage(RESTORE_PAGE);
  }

  function closeRestoreDialog() {
    setShowRestoreDialog(false);
    if (serverError === 'consent-required') {
      setFocusTarget({ name: serverConsent === 'privacy' ? 'consentPrivacy' : 'consentSensitive', n: Date.now() });
    } else {
      setHeadingMove((n) => n + 1);
    }
  }

  function clearDraft() {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
  }

  function saveDraft() {
    const form = formRef.current;
    if (!form) return;
    setAnsweredCount(countAnswered(form));

    try {
      const draft = buildDraft(new FormData(form).entries(), DIAGNOSIS_VERSION, Date.now());
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // 저장 실패(프라이빗 브라우징 등)는 조용히 무시 — 스테퍼 자체는 계속 동작해야 한다.
    }
  }

  // 동의 체크를 켜면 그 칸의 오류(와 거부 안내)를 바로 지운다(4.1절 "체크 시 오류 해제").
  function handleChange(e: React.FormEvent<HTMLFormElement>) {
    saveDraft();
    const t = e.target;
    if (t instanceof HTMLInputElement && t.type === 'checkbox' && t.checked && errorFields.has(t.name)) {
      setErrorFields((prev) => {
        const next = new Set(prev);
        next.delete(t.name);
        return next;
      });
    }
  }

  function fieldsForPage(pageIndex: number): { name: string; required: boolean }[] {
    if (pageIndex === 0) {
      return [
        { name: 'name', required: true },
        // 휴대전화/이메일은 개별 필수가 아니라 "둘 중 최소 1개"만 필수라 아래 목록에는
        // 넣지 않고 validatePage()에서 따로 확인한다(최소수집 원칙, 대표 결정 2026-09-14).
        { name: 'learningExperience', required: true },
        { name: 'consentPrivacy', required: true },
        { name: 'consentSensitive', required: true },
        { name: 'ageConfirmed', required: true },
      ];
    }
    const area = DIAGNOSIS_AREAS[pageIndex - 1];
    return DIAGNOSIS_QUESTIONS.filter((q) => q.area === area.code).map((q) => ({ name: q.code, required: true }));
  }

  function validatePage(pageIndex: number): boolean {
    const form = formRef.current;
    if (!form) return false;
    const data = new FormData(form);
    const missing = new Set<string>();
    for (const { name, required } of fieldsForPage(pageIndex)) {
      if (!required) continue;
      const value = data.get(name);
      if (value === null || (typeof value === 'string' && value.trim() === '')) missing.add(name);
    }
    if (pageIndex === 0) {
      const phone = (data.get('phone') as string | null)?.trim();
      const email = (data.get('email') as string | null)?.trim();
      if (!phone && !email) {
        missing.add('phone');
        missing.add('email');
      }
    }
    const ordered = pageIndex === 0 ? PAGE0_ORDER.filter((n) => missing.has(n)) : [...missing];
    setErrorFields(new Set(ordered));
    if (ordered.length > 0) {
      setFocusTarget({ name: ordered[0], n: Date.now() });
      return false;
    }
    return true;
  }

  function goNext() {
    if (!validatePage(page)) return;
    const nextPage = Math.min(page + 1, TOTAL_PAGES - 1);
    saveDraft();
    setPage(nextPage);
    setHeadingMove((n) => n + 1);
  }

  function goPrev() {
    setErrorFields(new Set());
    setPage((p) => Math.max(p - 1, 0));
    setHeadingMove((n) => n + 1);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // 뒤로 가기로 1페이지에 돌아가 동의를 풀고 다시 온 경우: 제출 시점 체크 상태로 판정해 1페이지 오류로 보낸다(11.1).
    if (!validatePage(0)) {
      setPage(0);
      return;
    }
    if (!validatePage(page)) return;
    setSubmitting(true);
    setSubmitError(false);
    try {
      const data = new FormData(e.currentTarget);
      await submitDiagnosis(data);
    } catch (err) {
      // submitDiagnosis는 성공·실패 모두 redirect()로 끝나고, Next는 그 promise를 NEXT_REDIRECT 오류로 reject한다.
      // 그래서 성공 판별과 초안 삭제를 여기서 한다(예전에는 await 뒤에서 지워 실제로는 실행되지 않았다).
      // 실패 redirect(/selfcheck/start?error=...)는 초안을 남겨 다시 열 때 답을 되살린다.
      if (err && typeof err === 'object' && 'digest' in err && String((err as { digest?: unknown }).digest).startsWith('NEXT_REDIRECT')) {
        if (isSubmitSuccessRedirect(err)) clearDraft();
        throw err;
      }
      setSubmitError(true);
      setSubmitting(false);
    }
  }

  const privacyError = errorFields.has('consentPrivacy');
  const sensitiveError = errorFields.has('consentSensitive');
  const contactError = errorFields.has('phone') || errorFields.has('email');
  const refusal = <RefusalBox />;

  return (
    <div className="mx-auto max-w-[840px] px-5 pb-12 pt-8 lg:pb-[104px] lg:pt-12">
      {showRestoreDialog && (
        <dialog
          ref={restoreDialogRef}
          aria-labelledby="draft-title"
          className={DIALOG}
          // 고르지 않고 Esc로 닫으면 첫 입력이 저장한 답을 덮어쓴다. 두 버튼 중 하나를 고를 때까지 다시 연다.
          onCancel={(e) => e.preventDefault()}
          onClose={(e) => e.currentTarget.showModal()}
        >
          <div className={DIALOG_PANEL}>
            <h2 id="draft-title" tabIndex={-1} className="text-title-3 text-ink outline-none">
              {DRAFT_RESTORE_COPY.title}
            </h2>
            <div className="flex flex-col gap-2 break-keep text-body text-ink-body">
              <p>{DRAFT_RESTORE_COPY.body}</p>
              <p>{DRAFT_RESTORE_COPY.consent}</p>
              <p>{DRAFT_RESTORE_COPY.shared}</p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:*:flex-1">
              <Button
                variant="secondary"
                onClick={() => {
                  clearDraft();
                  pendingDraftRef.current = null;
                  setHasDraft(false);
                  closeRestoreDialog();
                }}
              >
                {DRAFT_RESTORE_COPY.startNew}
              </Button>
              <Button
                onClick={() => {
                  if (pendingDraftRef.current) applyDraft(pendingDraftRef.current);
                  closeRestoreDialog();
                }}
              >
                {DRAFT_RESTORE_COPY.continue}
              </Button>
            </div>
          </div>
        </dialog>
      )}

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <div className="flex items-end justify-between gap-4">
            <h1 ref={headingRef} tabIndex={-1} className="break-keep text-title-m1 text-ink outline-none lg:text-title-2">
              {page === 0 ? '기본정보' : DIAGNOSIS_AREAS[page - 1].name}
            </h1>
            <p className="shrink-0 text-body-strong text-ink-body">
              <span className="sr-only">전체 {TOTAL_PAGES}쪽 중 {page + 1}쪽</span>
              <span aria-hidden="true">
                {page + 1}/{TOTAL_PAGES}
              </span>
            </p>
          </div>
          <ProgressBar value={((page + 1) / TOTAL_PAGES) * 100} />
          <p className="text-body text-ink-muted">
            {page === 0 ? '진단을 위해 몇 가지 정보가 필요해요' : `${DIAGNOSIS_QUESTIONS.length}문항 중 ${answeredCount}문항에 답했어요`}
          </p>
        </div>

        {serverError === 'consent-outdated' ? (
          <Notice tone="caution" urgent>
            {OUTDATED_ERROR_COPY.base}
            {hasDraft && ` ${OUTDATED_ERROR_COPY.answersKept}`}
          </Notice>
        ) : (
          serverError && <Notice tone="negative">{SUBMIT_ERROR_COPY[serverError]}</Notice>
        )}

        <form ref={formRef} onSubmit={handleSubmit} onChange={handleChange} noValidate className="flex flex-col gap-5">
          {/* ===== 1페이지: 기본정보 ===== */}
          <div hidden={page !== 0} className="flex flex-col gap-5">
            <div className={`${PANEL} flex flex-col gap-6`}>
              <div data-field="name">
                <TextField
                  id="name"
                  name="name"
                  label="이름"
                  required
                  placeholder="이름을 입력해 주세요"
                  defaultValue={defaultName}
                  autoComplete="name"
                  error={errorFields.has('name') ? '이름을 입력해 주세요' : undefined}
                />
              </div>
              {/* 휴대전화·이메일은 하나만 있으면 된다(최소수집 원칙). 둘 다 비었을 때만 두 칸에 같은 오류를 보인다. */}
              <div data-field="phone">
                <TextField
                  id="phone"
                  name="phone"
                  type="tel"
                  label="휴대전화"
                  placeholder="010-0000-0000"
                  defaultValue={defaultPhone}
                  autoComplete="tel"
                  aria-describedby="contact-help"
                  error={contactError ? CONTACT_ERROR : undefined}
                />
              </div>
              <div data-field="email" className="flex flex-col gap-2">
                <TextField
                  id="email"
                  name="email"
                  type="email"
                  label="이메일"
                  placeholder="example@email.com"
                  defaultValue={defaultEmail}
                  autoComplete="email"
                  aria-describedby="contact-help"
                  error={contactError ? CONTACT_ERROR : undefined}
                />
                <p id="contact-help" className="break-keep text-small text-ink-muted">
                  휴대전화와 이메일 가운데 하나는 꼭 입력해 주세요.
                </p>
              </div>

              <fieldset
                data-field="learningExperience"
                aria-describedby={errorFields.has('learningExperience') ? 'learningExperience-error' : undefined}
              >
                <legend className="text-body-strong text-ink">
                  도형심리 학습 경험<span aria-hidden="true"> *</span>
                </legend>
                <div className="mt-1 flex flex-col">
                  {EXPERIENCES.map((o) => (
                    <ChoiceField key={o.value} type="radio" name="learningExperience" value={o.value} required>
                      {o.label}
                    </ChoiceField>
                  ))}
                </div>
                {errorFields.has('learningExperience') && (
                  <p id="learningExperience-error" className="mt-1 text-small text-negative-strong">
                    지금까지의 학습 경험을 선택해 주세요
                  </p>
                )}
              </fieldset>

              <TextField id="certificateLevel" name="certificateLevel" label="보유 자격 수준 (선택)" placeholder="예: 도형기질활용지도자 2급" />
            </div>

            {/* 동의 3개는 각자 다른 상자·체크박스·오류 문구(제22조 구분 동의). */}
            {/* ① 개인정보 수집·이용 */}
            <section role="group" aria-labelledby="consent-privacy-title" className={`${PANEL} flex flex-col gap-3`}>
              <div id="consent-privacy-summary" className="break-keep flex flex-col gap-3">
                <h2 id="consent-privacy-title" className="text-title-4 text-ink">
                  {PRIVACY_CONSENT_COPY.title}
                </h2>
                <ul className="flex flex-col gap-2.5 text-body text-ink-body">
                  {PRIVACY_CONSENT_COPY.items.map((item) => (
                    <li key={item}>
                      <BoldText text={item} />
                    </li>
                  ))}
                </ul>
              </div>
              <ConsentCheck
                name="consentPrivacy"
                label={PRIVACY_CONSENT_COPY.check}
                describedBy="consent-privacy-summary"
                error={privacyError ? PRIVACY_CONSENT_COPY.error : null}
              />
              <a
                href="/legal/privacy"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={PRIVACY_CONSENT_COPY.linkSr}
                className={`inline-flex min-h-11 items-center self-start rounded-tag text-body-strong text-brand-700 underline underline-offset-4 ${FOCUS}`}
              >
                {PRIVACY_CONSENT_COPY.link}
              </a>
            </section>
            {privacyError && !sensitiveError && refusal}

            {/* ② 민감정보 처리(sc-v1 원문). 고지 4항목은 요약·자세히 모두 항상 보인다(접지 않음). */}
            <section role="group" aria-labelledby="consent-sensitive-title" className={`${PANEL} flex flex-col gap-3`}>
              <div id="consent-sensitive-summary" className="break-keep flex flex-col gap-3 text-body text-ink-body">
                <h2 id="consent-sensitive-title" className="text-title-4 text-ink [&_strong]:font-bold">
                  <BoldText text={SENSITIVE.title} />
                </h2>
                <p>{SENSITIVE.what}</p>
                <p>
                  <BoldText text={SENSITIVE.intro} />
                </p>
                <ul className="flex flex-col gap-3">
                  {SENSITIVE.items.map((item) => (
                    <li key={item.key} className="flex flex-col gap-0.5">
                      <span>
                        <BoldText text={item.summary} />
                      </span>
                      <span>
                        <BoldText text={item.detail} />
                      </span>
                    </li>
                  ))}
                </ul>
                <p>{SENSITIVE.linkNotice}</p>
              </div>
              <input type="hidden" name="consentSensitiveVersion" value={CURRENT_SENSITIVE_CONSENT_VERSION} />
              <ConsentCheck
                name="consentSensitive"
                label={SENSITIVE.check}
                describedBy="consent-sensitive-summary"
                error={sensitiveError ? SENSITIVE_REFUSAL_COPY.error : null}
              />
              <p className="break-keep text-body text-ink-body">{SENSITIVE.withdraw}</p>
            </section>
            {sensitiveError && refusal}

            {/* ③ 만 14세 이상. 회원가입과 달리 이 화면은 로그인 없이 개인정보를 직접 수집하는 첫 경로라
                별도 연령 확인이 필요하다(PIPA 제22조의2). RPC(submit_diagnosis)도 서버에서 다시 확인한다. */}
            <div className={PANEL}>
              <ConsentCheck name="ageConfirmed" label={AGE_CONFIRM_COPY.check} error={errorFields.has('ageConfirmed') ? AGE_CONFIRM_COPY.error : null} />
            </div>
          </div>

          {/* ===== 2~7페이지: 영역별 5문항 ===== */}
          {DIAGNOSIS_AREAS.map((area, areaIdx) => (
            <div key={area.code} hidden={page !== areaIdx + 1} className="flex flex-col gap-5">
              {errorFields.size > 0 && page === areaIdx + 1 && (
                <Notice tone="negative">5문항 중 {errorFields.size}문항에 아직 답하지 않았어요. 표시된 문항에 답해 주세요.</Notice>
              )}
              {DIAGNOSIS_QUESTIONS.map((q, i) =>
                q.area !== area.code ? null : (
                  <QuestionFieldset
                    key={q.code}
                    no={i + 1}
                    question={q.text}
                    field={q.code}
                    error={errorFields.has(q.code) ? '이 문항에 답해 주세요' : undefined}
                  >
                    {DIAGNOSIS_SCALE_LABELS.map((s) => (
                      <ChoiceField key={s.score} type="radio" name={q.code} value={s.score} required>
                        {s.label}
                      </ChoiceField>
                    ))}
                  </QuestionFieldset>
                )
              )}
            </div>
          ))}

          {submitError && <Notice tone="negative">제출하지 못했어요. 잠시 후 다시 시도해 주세요.</Notice>}

          {page === 0 ? (
            <Button onClick={goNext} full>
              다음
            </Button>
          ) : (
            <div className="flex justify-between gap-3">
              <Button variant="secondary" onClick={goPrev}>
                이전
              </Button>
              {page < TOTAL_PAGES - 1 ? (
                <Button key="next" onClick={goNext}>
                  다음
                </Button>
              ) : (
                <Button key="submit" type="submit" disabled={submitting}>
                  {submitting ? '제출하는 중이에요' : '제출하고 결과 보기'}
                </Button>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

const CONTACT_ERROR = '휴대전화 또는 이메일 중 최소 1개는 입력해 주세요';

// 동의 체크 행: 라벨 전체가 터치 영역(52px), 24px 체크박스. 오류는 칸 바로 아래(aria-live polite, 아이콘 + 글자).
function ConsentCheck({ name, label, describedBy, error }: { name: string; label: string; describedBy?: string; error: string | null }) {
  const errorId = `${name}-error`;
  const describedByIds = [describedBy, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  return (
    <div data-field={name} className="flex flex-col gap-1">
      <label className="flex min-h-[52px] cursor-pointer items-center gap-3 text-body-strong text-ink">
        <input
          type="checkbox"
          name={name}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedByIds}
          className={`h-6 w-6 shrink-0 accent-brand-700 ${FOCUS} ${error ? 'outline-2 outline-negative' : ''}`}
        />
        <span className="break-keep">{label}</span>
      </label>
      <div aria-live="polite">
        {error && (
          <p id={errorId} className="flex items-start gap-1.5 break-keep text-small-strong text-negative-strong">
            <span aria-hidden="true">⚠</span>
            <span>{error}</span>
          </p>
        )}
      </div>
    </div>
  );
}

// 동의하지 않을 때의 다른 길(D2). 오류가 아니라 대안이므로 중립 톤. 포커스는 옮기지 않는다(체크박스에 남아 바로 고칠 수 있게).
function RefusalBox() {
  return (
    <div role="region" aria-label={SENSITIVE_REFUSAL_COPY.altTitle} className={`${PANEL} flex flex-col gap-3`}>
      <p className="break-keep text-body text-ink-body">{SENSITIVE_REFUSAL_COPY.notSent}</p>
      <p className="break-keep text-body-strong text-ink">{SENSITIVE_REFUSAL_COPY.altTitle}</p>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <ButtonLink href="/courses" variant="secondary">
          {SENSITIVE_REFUSAL_COPY.courses}
        </ButtonLink>
        <a href={phoneHref} className={buttonClass({ variant: 'secondary' })}>
          {fill(SENSITIVE_REFUSAL_COPY.phone, { phone: siteConfig.phone })}
        </a>
      </div>
      <p className="text-small text-ink-muted">{fill(SENSITIVE_REFUSAL_COPY.hours, { hours: siteConfig.supportHours })}</p>
    </div>
  );
}
