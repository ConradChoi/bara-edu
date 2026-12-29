'use client';

import { useId, useRef, useState, useTransition } from 'react';
import { deleteMember, setMemberHidden } from '@/app/actions/admin-members';
import { DELETE_REASONS, HAS_HISTORY, needsIdentity, type MemberListView } from '@/lib/member-delete';

const SMALL = 'whitespace-nowrap rounded-pill border px-3 py-1.5 text-[12px] font-medium';
const FIELD = 'rounded-md border border-n-3 bg-n-0 p-2.5 text-[13px] text-n-9 outline-none focus:border-pink';

type Props = {
  member: { id: string; name: string; email: string | null };
  hidden: boolean;
  hasHistory: boolean;
  view: MemberListView;
};

// 회원 관리 목록의 「관리」 칸. docs/02-design/features/bara-edu-lms.admin-member-hide-delete.md 6장
export default function MemberRowActions({ member, hidden, hasHistory, view }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [reason, setReason] = useState('');
  const id = useId();

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const input = { reason, memo: String(form.get('memo') ?? ''), identityChecked: form.get('identityChecked') === 'on' };
    setError(undefined);
    start(async () => {
      // 성공하면 목록으로 이동하므로 돌아오는 값은 실패뿐이다
      const r = await deleteMember(member.id, view, input).catch((err: unknown) => {
        if (String((err as { digest?: unknown })?.digest).startsWith('NEXT_')) throw err;
        return { error: '연결이 끊겨 결과를 알 수 없어요. 목록을 새로고침해 회원이 남아 있는지 확인해 주세요.' };
      });
      if (r) setError(r.error);
    });
  };

  return (
    <div className="flex items-center gap-1.5">
      <form action={setMemberHidden.bind(null, member.id, !hidden, view)}>
        <button type="submit" aria-label={`${member.name} ${hidden ? '숨김 해제' : '숨기기'}`} className={`${SMALL} border-n-3 text-n-7`}>
          {hidden ? '숨김 해제' : '숨기기'}
        </button>
      </form>
      {hasHistory ? (
        <span title={HAS_HISTORY} className={`${SMALL} cursor-not-allowed border-n-3 text-n-6`}>
          삭제 불가<span className="sr-only">: {HAS_HISTORY}</span>
        </span>
      ) : (
        <button
          type="button"
          aria-label={`${member.name} 삭제`}
          onClick={() => {
            // 취소했다가 다시 열면 처음 상태로 시작한다
            dialogRef.current?.querySelector('form')?.reset();
            setReason('');
            setError(undefined);
            dialogRef.current?.showModal();
            cancelRef.current?.focus();
          }}
          className={`${SMALL} border-danger text-danger-strong`}
        >
          삭제
        </button>
      )}
      {!hasHistory && (
        <dialog
          ref={dialogRef}
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-desc`}
          onCancel={(e) => pending && e.preventDefault()}
          className="m-auto max-w-[calc(100vw-32px)] rounded-lg border border-n-3 p-0 shadow-lg backdrop:bg-n-9/40"
        >
          <form onSubmit={submit} className="flex w-[380px] max-w-full flex-col gap-4 p-5">
            <div className="flex flex-col gap-1.5">
              <h2 id={`${id}-title`} className="text-[15px] font-semibold text-n-9">
                회원을 삭제할까요?
              </h2>
              <p className="break-all text-[13px] font-medium text-n-9">
                {member.name} ({member.email ?? '이메일 없음'})
              </p>
              <p id={`${id}-desc`} className="break-keep text-[13px] text-n-7">
                계정과 회원 정보를 모두 지우고, 되돌릴 수 없어요. 목록에서만 빼려면 숨기기를 사용해 주세요.
              </p>
            </div>
            <label className="flex flex-col gap-1.5 text-[13px] text-n-7">
              삭제 사유
              <select name="reason" required value={reason} onChange={(e) => setReason(e.target.value)} className={FIELD}>
                <option value="">골라 주세요</option>
                {DELETE_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              {reason === 'spam' && <span className="break-keep">이름·이메일이 무작위 글자이거나 자동 프로그램으로 가입한 계정일 때만 골라 주세요.</span>}
            </label>
            {needsIdentity(reason) && (
              <label className="flex items-start gap-2 break-keep text-[13px] text-n-9">
                <input type="checkbox" name="identityChecked" required className="mt-0.5 size-4 shrink-0 accent-indigo" />
                가입 이메일로 본인이 맞는지 확인했어요. 삭제한 뒤 결과도 직접 알려 드릴게요.
              </label>
            )}
            <label className="flex flex-col gap-1.5 text-[13px] text-n-7">
              {reason === 'other' ? '메모 (5자 이상)' : '메모 (선택)'}
              <textarea name="memo" required={reason === 'other'} maxLength={100} className={`min-h-[72px] ${FIELD}`} />
              <span className="break-keep">이름·연락처를 적지 마세요. 메모는 2년 동안 보관되고 고칠 수 없어요.</span>
            </label>
            {error && (
              <p role="alert" className="break-keep text-[13px] font-medium text-danger-strong">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <button
                ref={cancelRef}
                type="button"
                disabled={pending}
                onClick={() => dialogRef.current?.close()}
                className="h-[38px] flex-1 rounded-pill border border-n-3 text-[13px] font-medium text-n-7"
              >
                취소
              </button>
              <button type="submit" disabled={pending} className="h-[38px] flex-1 rounded-pill bg-danger-strong text-[13px] font-semibold text-white disabled:opacity-60">
                {pending ? '삭제하는 중이에요' : '삭제'}
              </button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}
