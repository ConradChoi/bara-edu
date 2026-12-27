import type { ReactNode } from 'react';

// 초록: 모집 중·승인 완료·학습 완료 / 보라: 다음 모집 준비 중·필수 / 주황: 개강 준비 중·입금 대기 중
// 빨강: 정원 마감·반려 / 회색: 모집 마감·기한 지남·검토 중
export type StatusTone = 'positive' | 'brand' | 'caution' | 'negative' | 'neutral';

const TONE: Record<StatusTone, string> = {
  positive: 'bg-positive-soft text-positive-strong',
  brand: 'bg-brand-100 text-brand-700',
  caution: 'bg-caution-soft text-caution-strong',
  negative: 'bg-negative-soft text-negative-strong',
  neutral: 'bg-surface-disabled text-ink-body',
};

export default function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-tag px-2 py-[3px] text-small-strong ${TONE[tone]}`}>
      {children}
    </span>
  );
}
