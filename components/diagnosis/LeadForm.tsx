import { submitDiagnosisLead } from '@/app/actions/diagnosis';
import ChoiceField from '@/components/ui/ChoiceField';
import ConsentNotice from '@/components/ui/ConsentNotice';
import Notice from '@/components/ui/Notice';
import SubmitButton from '@/components/ui/SubmitButton';
import TextField from '@/components/ui/TextField';
import { FOCUS } from '@/components/ui/Button';
import { LEAD_CONSENT } from '@/data/consent-copy';
import { INSTRUCTOR_CANDIDATE_DISCLAIMER } from '@/data/diagnosis/config';

const ERROR_MESSAGE: Record<string, string> = {
  validation: '이름·연락처를 적고 동의 칸에 표시했는지 확인해 주세요.',
  failed: '문의를 접수하지 못했어요. 잠시 후 다시 시도해 주세요.',
};

// 강사과정 관심 문의 폼(F-DIAG-15). tier=instructor_candidate 결과 화면에서만 렌더된다
// (호출부에서 조건 확인). 다른 액션들과 동일하게 redirect + 쿼리파라미터로 성공/실패를
// 표시하는 이 프로젝트의 기본 패턴을 그대로 따른다 — 페이지 전환 없이 그 자리에서 보여주는
// 인라인 상태가 필요하다면(flows.md 1.7 제안) 이후 useActionState로 바꿀 수 있지만,
// 이번 구현은 기존 admin-exam-bank.ts 등과 동일한 단순한 패턴을 우선한다.
export default function LeadForm({
  token,
  prefillName,
  prefillContact,
  leadSuccess,
  leadError,
}: {
  token: string;
  prefillName?: string;
  prefillContact?: string;
  leadSuccess?: boolean;
  leadError?: string;
}) {
  if (leadSuccess) {
    return (
      <Notice tone="positive">
        <p className="text-body-strong">문의가 접수됐어요.</p>
        <p>강사과정 소식이 준비되면 안내드릴게요.</p>
      </Notice>
    );
  }

  return (
    <section className="flex flex-col gap-5 rounded-panel border border-line bg-white p-5 lg:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="text-title-4 text-ink">강사과정이 열리면 안내받기</h2>
        <p className="break-keep text-body text-ink-body">
          아직 강사과정은 별도 문의로만 안내드리고 있어요. 연락처를 남겨 주시면 준비되는 대로 안내해 드릴게요.
        </p>
      </div>
      {leadError && ERROR_MESSAGE[leadError] && <Notice tone="negative">{ERROR_MESSAGE[leadError]}</Notice>}
      <form action={submitDiagnosisLead.bind(null, token)} className="flex max-w-[560px] flex-col gap-5">
        <TextField id="lead-name" name="name" label="이름" required defaultValue={prefillName} autoComplete="name" />
        <TextField
          id="lead-contact"
          name="contact"
          label="연락처(휴대전화 또는 이메일)"
          required
          defaultValue={prefillContact}
          placeholder="010-0000-0000"
        />
        <TextField id="lead-message" name="message" label="한 줄 메모 (선택)" maxLength={100} placeholder="궁금한 점이나 하고 싶은 말을 남겨 주세요" />
        <div className="flex flex-col">
          <ChoiceField type="checkbox" name="consentContact" aria-describedby="lead-consent" required>
            <a href="/legal/privacy" target="_blank" className={`rounded-tag text-brand-700 underline underline-offset-4 ${FOCUS}`}>
              개인정보 수집·이용
            </a>
            과 안내 연락에 동의합니다 (필수)
          </ChoiceField>
          <ConsentNotice id="lead-consent" items={LEAD_CONSENT} />
        </div>
        <SubmitButton pendingLabel="신청하는 중이에요">안내받기 신청</SubmitButton>
      </form>
      <p className="break-keep text-small text-ink-muted">{INSTRUCTOR_CANDIDATE_DISCLAIMER}</p>
    </section>
  );
}
