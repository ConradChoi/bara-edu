import type { InputHTMLAttributes, ReactNode } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className' | 'children'> & {
  type: 'checkbox' | 'radio';
  children: ReactNode;
};

// 체크·하나 고르기. 브라우저 기본 입력에 색만 입힌다(키보드·스크린리더 동작을 그대로 쓰려고).
export default function ChoiceField({ type, children, ...input }: Props) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5 text-body text-ink has-disabled:cursor-not-allowed has-disabled:text-ink-muted">
      <input
        {...input}
        type={type}
        className="mt-px h-6 w-6 shrink-0 accent-brand-700 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brand-700"
      />
      <span>{children}</span>
    </label>
  );
}
