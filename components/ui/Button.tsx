import type { ButtonHTMLAttributes, ComponentProps } from 'react';
import Link from 'next/link';

type Look = { variant?: 'primary' | 'secondary'; size?: 'lg' | 'md'; full?: boolean };

export const FOCUS =
  'focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brand-700';

const VARIANT = {
  primary: 'border-brand-700 bg-brand-700 text-white hover:bg-brand-700/90',
  secondary: 'border-brand-200 bg-white text-brand-700 hover:bg-brand-50',
};

// 높이는 최소값이다 — 글자를 키우거나 두 줄이 되어도 잘리지 않게.
export function buttonClass({ variant = 'primary', size = 'lg', full = false }: Look = {}): string {
  return [
    'inline-flex items-center justify-center rounded-control border px-6 py-2 text-center text-button transition-colors',
    size === 'lg' ? 'min-h-[52px]' : 'min-h-11',
    full ? 'w-full' : '',
    VARIANT[variant],
    'disabled:cursor-not-allowed disabled:border-surface-disabled disabled:bg-surface-disabled disabled:text-ink-muted',
    FOCUS,
  ]
    .filter(Boolean)
    .join(' ');
}

export function Button({
  variant,
  size,
  full,
  type = 'button',
  ...props
}: Look & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'>) {
  return <button {...props} type={type} className={buttonClass({ variant, size, full })} />;
}

export function ButtonLink({ variant, size, full, ...props }: Look & Omit<ComponentProps<typeof Link>, 'className'>) {
  return <Link {...props} className={buttonClass({ variant, size, full })} />;
}
