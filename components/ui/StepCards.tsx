import type { Step } from '@/data/guide';

// 번호가 있는 순서. 768px 미만은 번호가 왼쪽에 오는 목록, 이상은 카드다.
export default function StepCards({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-4">
      {steps.map((step, i) => (
        <li
          key={step.title}
          className="flex gap-4 md:flex-col md:gap-2 md:rounded-card md:border md:border-line md:bg-white md:p-[26px]"
        >
          <span aria-hidden="true" className="w-5 shrink-0 text-title-m2 leading-[1.2] text-brand-700 md:w-auto md:text-title-m1">
            {i + 1}
          </span>
          <div className="flex min-w-0 flex-col md:gap-2">
            <h3 className="text-title-4 text-ink">{step.title}</h3>
            <p className="break-keep text-body text-ink-body">{step.description}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
