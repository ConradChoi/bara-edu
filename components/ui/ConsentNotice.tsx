import type { ConsentItem } from '@/data/consent-copy';

// 개인정보 동의 칸 바로 아래에 늘 펼쳐 두는 안내. 동의 칸의 aria-describedby로 연결한다.
export default function ConsentNotice({ id, items }: { id: string; items: readonly ConsentItem[] }) {
  return (
    <dl id={id} className="flex flex-col gap-2.5 rounded-control bg-surface-subtle px-4 py-3.5 text-small">
      {items.map(([label, text]) => (
        <div key={label} className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="shrink-0 text-small-strong text-ink sm:w-20">{label}</dt>
          <dd className="min-w-0 break-keep text-ink-body">{text}</dd>
        </div>
      ))}
    </dl>
  );
}
