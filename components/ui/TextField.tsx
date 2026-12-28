import type { InputHTMLAttributes, Ref } from 'react';
import { FOCUS } from '@/components/ui/Button';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> & {
  id: string;
  label: string;
  help?: string;
  // 있으면 도움말 자리에 오류 글을 보이고 칸을 오류 모양으로 바꾼다.
  error?: string;
  // 다른 알림 상자 없이 이 글만으로 오류를 알릴 때 켠다(화면낭독기가 바로 읽는다).
  announceError?: boolean;
  ref?: Ref<HTMLInputElement>;
};

export default function TextField({ id, label, help, error, announceError, ref, required, ...input }: Props) {
  const note = error ?? help;
  const noteId = note ? `${id}-note` : undefined;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-body-strong text-ink">
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        {...input}
        ref={ref}
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={[input['aria-describedby'], noteId].filter(Boolean).join(' ') || undefined}
        className={`min-h-[52px] w-full rounded-control border bg-white px-4 text-body text-ink placeholder:text-ink-muted disabled:bg-surface-disabled disabled:text-ink-muted ${
          error
            ? 'border-negative ring-1 ring-negative'
            : 'border-line-strong'
        } ${FOCUS}`}
      />
      {note && (
        <p id={noteId} role={error && announceError ? 'alert' : undefined} className={`text-small break-keep ${error ? 'text-negative-strong' : 'text-ink-muted'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
