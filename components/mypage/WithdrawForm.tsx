'use client';

import { clearSelfcheckTraces } from '@/components/diagnosis/selfcheck-draft';
import { buttonClass, FOCUS } from '@/components/ui/Button';
import FormDialog from '@/components/ui/FormDialog';
import { WITHDRAWAL_REASONS } from '@/data/account-settings';

const FIELD = `w-full rounded-control border border-line-strong bg-white px-4 text-body text-ink placeholder:text-ink-muted ${FOCUS}`;

// 탈퇴 사유 선택(필수) + 서술(선택) 없이 곧바로 탈퇴되지 않아야 한다는 대표 요청
// (2026-09-16)에 따라 기존 confirm() 한 번짜리 폼을 FormDialog로 교체했다. 파일명은
// import 경로를 바꾸지 않기 위해 그대로 WithdrawForm으로 유지한다.
export default function WithdrawForm({ action }: { action: (formData: FormData) => void | Promise<void> }) {
  return (
    <FormDialog
      look="renewal"
      triggerLabel="회원 탈퇴"
      triggerClassName={`cursor-pointer ${buttonClass({ variant: 'secondary', size: 'md' })}`}
      title="정말 탈퇴하시겠어요?"
      submitLabel="탈퇴하기"
      tone="danger"
      action={action}
      onSubmit={clearSelfcheckTraces}
    >
      <p className="break-keep text-body text-ink-body">되돌릴 수 없어요. 탈퇴 사유를 알려 주시면 서비스를 고치는 데 참고할게요.</p>
      <label className="flex flex-col gap-2 text-body-strong text-ink">
        탈퇴 사유
        <select name="reason" required defaultValue="" className={`min-h-[52px] ${FIELD}`}>
          <option value="" disabled>
            선택해 주세요
          </option>
          {WITHDRAWAL_REASONS.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-2 text-body-strong text-ink">
        자세한 사유 (선택)
        <textarea name="detail" placeholder="남겨 주시면 큰 도움이 돼요" className={`min-h-[96px] py-3 ${FIELD}`} />
      </label>
    </FormDialog>
  );
}
