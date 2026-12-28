'use client';

import { useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from 'react';
import { BANNER_ERRORS, type BannerError } from '@/lib/banner-rules';

const noSubscribe = () => () => {};

// 저장에 실패하면 화면을 옮기지 않고 여기에 이유를 보여 준다. 옮기면 적은 글과 고른 사진이 사라진다.
// 성공하면 액션이 화면을 옮기고, 부모가 key를 바꿔 새 값으로 다시 그린다.
export default function BannerForm({
  action,
  submitLabel,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<{ error: BannerError }>;
  submitLabel: string;
  className: string;
  children: ReactNode;
}) {
  // 스크립트가 준비되기 전에는 쓰지 못하게 한다. 그 사이 고른 사진은 줄이지 않은 원본(위치 정보 포함)으로 올라갈 수 있다.
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<BannerError | null>(null);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const formData = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await action(formData);
      startTransition(() => setError(result?.error ?? null));
    });
  };

  return (
    <form onSubmit={onSubmit}>
      <fieldset disabled={!ready} className={`min-w-0 ${className}`}>
        {children}
        <p role="alert" className="text-[13px] font-medium text-danger-strong">
          {error && BANNER_ERRORS[error]}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="cursor-pointer self-end rounded-pill bg-pink-deep px-4 py-1.5 text-[12.5px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? '저장하고 있어요' : submitLabel}
        </button>
      </fieldset>
    </form>
  );
}
