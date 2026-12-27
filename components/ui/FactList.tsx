import type { ReactNode } from 'react';

// 이름과 값이 나란한 목록(강사, 정원, 등록번호 등).
export default function FactList({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="flex flex-col gap-2.5">
      {items.map(([label, value]) => (
        <div key={label} className="flex items-baseline gap-3">
          <dt className="w-[84px] shrink-0 text-body text-ink-muted sm:w-[104px]">{label}</dt>
          <dd className="min-w-0 flex-1 break-words text-body-strong leading-[1.6] text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
