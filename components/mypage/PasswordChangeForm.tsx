'use client';

import { useState } from 'react';
import { flushSync } from 'react-dom';
import PasswordField from '@/components/auth/PasswordField';
import SubmitButton from '@/components/ui/SubmitButton';

// 서버에 보내기 전에 길이와 일치만 먼저 확인한다. 최종 확인은 서버가 한다(app/actions/account.ts).
export default function PasswordChangeForm({ action }: { action: (formData: FormData) => void | Promise<void> }) {
  const [shown, setShown] = useState(false);
  const [problem, setProblem] = useState<'short' | 'mismatch' | null>(null);
  const shared = { shown, onToggle: () => setShown((v) => !v), required: true, maxLength: 200 };

  return (
    <form
      action={action}
      onSubmit={(e) => {
        const data = new FormData(e.currentTarget);
        const next = String(data.get('newPassword') ?? '');
        const found = next.length < 8 ? 'short' : next !== data.get('confirmPassword') ? 'mismatch' : null;
        // 오류 글과 칸 연결이 그려진 뒤에 초점을 옮겨야 화면낭독기가 오류까지 읽는다.
        flushSync(() => setProblem(found));
        if (found) {
          e.preventDefault();
          document.getElementById(found === 'short' ? 'newPassword' : 'confirmPassword')?.focus();
        }
      }}
      className="mt-4 flex max-w-[460px] flex-col gap-5"
    >
      <PasswordField {...shared} id="currentPassword" name="currentPassword" label="현재 비밀번호" toggleName="현재 비밀번호" autoComplete="current-password" />
      <PasswordField
        {...shared}
        id="newPassword"
        name="newPassword"
        label="새 비밀번호"
        hint="8자 이상으로 정해 주세요."
        toggleName="새 비밀번호"
        autoComplete="new-password"
        invalid={problem === 'short'}
        describedBy={problem === 'short' ? 'password-problem' : undefined}
      />
      <PasswordField
        {...shared}
        id="confirmPassword"
        name="confirmPassword"
        label="새 비밀번호 확인"
        toggleName="새 비밀번호 확인"
        autoComplete="new-password"
        invalid={problem === 'mismatch'}
        describedBy={problem === 'mismatch' ? 'password-problem' : undefined}
      />
      <p id="password-problem" aria-live="polite" className="-mt-2 text-small text-negative-strong empty:hidden">
        {problem === 'short' ? '새 비밀번호는 8자 이상이어야 해요.' : problem === 'mismatch' ? '새 비밀번호가 서로 달라요.' : null}
      </p>
      <SubmitButton pendingLabel="바꾸는 중이에요">비밀번호 바꾸기</SubmitButton>
    </form>
  );
}
