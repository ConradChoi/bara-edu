'use client';

import { useActionState, useEffect, useRef } from 'react';
import { resendConfirmation, type AuthFormState } from '@/app/actions/auth';
import { CheckIcon, AlertIcon } from '@/components/error/icons';
import { INPUT_LG } from '@/components/auth/PasswordField';
import { NOTICE, NOTICE_INFO, PRIMARY_BTN, SECONDARY_BTN } from '@/components/auth/styles';

const initialState: AuthFormState = undefined;

// size="lg": 가입 마무리의 만료·무효 화면용(디자인 스펙 V-2.4). 기본값 md는 가입·로그인의 메일 확인 안내용(버튼만).
export default function ResendConfirmationForm({ defaultEmail, size = 'md' }: { defaultEmail?: string; size?: 'md' | 'lg' }) {
  const [state, formAction, pending] = useActionState(resendConfirmation, initialState);
  const doneRef = useRef<HTMLDivElement>(null);
  const sent = Boolean(state && 'pendingConfirmation' in state);
  useEffect(() => {
    if (sent && size === 'lg') doneRef.current?.focus();
  }, [sent, size]);

  if (size === 'lg') {
    if (state && 'pendingConfirmation' in state) {
      return (
        <div ref={doneRef} tabIndex={-1} aria-live="polite" className="flex gap-3 rounded-control bg-surface-subtle px-4 py-3 text-body text-ink outline-none">
          <CheckIcon className="mt-0.5 size-6 shrink-0 text-positive-strong" />
          <div className="flex flex-col gap-2 break-keep">
            <p>
              <span className="break-all font-semibold">{state.email}</span>로 메일을 보냈어요. 몇 분 안에 오지 않으면 스팸메일함을 확인해 주세요.
            </p>
            <p>메일이 오지 않으면 아래에서 처음부터 다시 가입해 주세요.</p>
          </div>
        </div>
      );
    }
    const err = state && 'error' in state ? state.error : null;
    return (
      <form action={formAction} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="resend-email" className="text-body font-semibold text-ink">
            가입한 이메일
          </label>
          <input
            id="resend-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            defaultValue={defaultEmail}
            aria-invalid={err ? true : undefined}
            aria-describedby={err ? 'resend-email-error' : undefined}
            className={INPUT_LG}
          />
        </div>
        {err && (
          <p id="resend-email-error" className={NOTICE}>
            <AlertIcon className="mt-0.5 size-6 shrink-0 text-negative-strong" />
            {err}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className={PRIMARY_BTN}
        >
          {pending ? '보내는 중이에요' : '메일 다시 받기'}
        </button>
      </form>
    );
  }

  // 방금 쓴 주소로만 다시 보낸다. 주소를 잘못 썼으면 처음부터 다시 쓰게 안내한다(AuthForm).
  const sentTo = state && 'pendingConfirmation' in state ? state.email : null;
  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="email" value={defaultEmail ?? ''} />
      <button type="submit" disabled={pending} aria-busy={pending} className={SECONDARY_BTN}>
        {pending ? '보내는 중이에요' : '메일 다시 받기'}
      </button>
      <div aria-live="polite">
        {sentTo && (
          <p className={NOTICE_INFO}>
            <span className="break-all font-semibold">{sentTo}</span>로 메일을 보냈어요. 몇 분 안에 오지 않으면 스팸메일함을 확인해 주세요.
          </p>
        )}
      </div>
      {state && 'error' in state && (
        <p role="alert" className="text-small text-negative-strong break-keep">
          {state.error}
        </p>
      )}
    </form>
  );
}
