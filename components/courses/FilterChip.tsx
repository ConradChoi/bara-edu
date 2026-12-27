import Link from 'next/link';
import { FOCUS } from '@/components/ui/Button';

export default function FilterChip({ label, href, active = false }: { label: string; href: string; active?: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'true' : undefined}
      className={`inline-flex min-h-11 items-center rounded-pill border px-[15px] text-body-strong transition-colors lg:px-5 ${FOCUS} ${
        active
          ? 'border-brand-700 bg-brand-700 text-white'
          : 'border-line-strong bg-white text-ink-body hover:border-brand-700 hover:text-brand-700'
      }`}
    >
      {label}
    </Link>
  );
}
