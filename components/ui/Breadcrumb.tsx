import Link from 'next/link';
import { FOCUS } from '@/components/ui/Button';

// 지금 위치. 마지막 항목(지금 화면)은 링크가 없다. PC에서만 보인다(Figma 모바일 화면에는 없음).
export default function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="현재 위치" className="hidden lg:block">
      <ol className="flex flex-wrap gap-1.5 text-small text-ink-muted">
        {items.map((item, i) => (
          <li key={item.label} className="flex gap-1.5">
            {i > 0 && <span aria-hidden="true">&gt;</span>}
            {item.href ? (
              <Link href={item.href} className={`rounded-tag hover:text-brand-700 hover:underline ${FOCUS}`}>
                {item.label}
              </Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
