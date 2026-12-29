'use client';

import { useId, useRef, type ReactNode } from 'react';
import { DIALOG, DIALOG_PANEL, dialogButton } from '@/components/ui/dialog-look';

type FormDialogProps = {
  triggerLabel: string;
  triggerClassName?: string;
  title: string;
  submitLabel?: string;
  widthClassName?: string;
  // 회원탈퇴처럼 파괴적인 작업의 확정 버튼을 danger 색으로 구분하기 위해 추가
  // (ConfirmDialog의 tone prop과 동일한 목적, 2026-09-16).
  tone?: 'neutral' | 'danger';
  // 'renewal': 사용자 화면의 새 디자인. 기본값은 관리자 화면 모양 그대로다.
  look?: 'renewal';
  action: (formData: FormData) => void | Promise<void>;
  // 보내기 직전에 브라우저에서 할 일(예: 이 기기에 남은 값 지우기)
  onSubmit?: () => void;
  children: ReactNode;
};

// ConfirmDialog와 동일한 patttern(native <dialog> + 그 안의 <form action={action}>)을
// 재사용하되, 확인 문구 하나가 아니라 임의의 입력 필드를 담을 수 있게 일반화한 버전.
// "추가" 버튼을 누르면 바로 목록에 반영되던 문제은행 문항 등록 흐름을, 레이어 팝업에서
// 다 입력한 뒤 확정하는 방식으로 바꿔달라는 관리자 요청으로 신규 추가(2026-09-12).
export default function FormDialog({
  triggerLabel,
  triggerClassName,
  title,
  submitLabel = '등록',
  widthClassName = 'w-[360px]',
  tone = 'neutral',
  look,
  action,
  onSubmit,
  children,
}: FormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const renewal = look === 'renewal';

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={triggerClassName ?? 'rounded-pill bg-pink-deep px-4 py-1.5 text-[12.5px] font-semibold text-white'}
      >
        {triggerLabel}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={renewal ? titleId : undefined}
        className={renewal ? DIALOG : 'rounded-lg border border-n-3 p-0 shadow-lg backdrop:bg-n-9/40'}
      >
        {/* multipart/form-data는 파일 입력이 없는 폼에도 문제 없이 동작해, 이 컴포넌트를
            공용으로 쓰면서도 파일 업로드가 필요한 호출부(사진 첨부 등)를 특별 취급할
            필요가 없다(courses/[slug]/apply 폼과 동일 방식, 2026-09-16). */}
        <form action={action} onSubmit={onSubmit} encType="multipart/form-data" className={renewal ? DIALOG_PANEL : `flex ${widthClassName} flex-col gap-4 p-5`}>
          <h2 id={renewal ? titleId : undefined} className={renewal ? 'text-title-3 text-ink' : 'text-[15px] font-semibold text-n-9'}>
            {title}
          </h2>
          <div className={`flex flex-col ${renewal ? 'gap-5' : 'gap-3'}`}>{children}</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className={renewal ? dialogButton('cancel') : 'h-[38px] flex-1 rounded-pill border border-n-3 text-[13px] font-medium text-n-7'}
            >
              취소
            </button>
            <button
              type="submit"
              className={
                renewal
                  ? dialogButton(tone)
                  : `h-[38px] flex-1 rounded-pill text-[13px] font-semibold text-white ${tone === 'danger' ? 'bg-danger-strong' : 'bg-pink-deep'}`
              }
            >
              {submitLabel}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
