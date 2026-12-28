import type { ReactNode } from 'react';

const TONE = {
  positive: 'bg-positive-soft',
  caution: 'bg-caution-soft',
  negative: 'bg-negative-soft',
};

// 화면 위쪽 결과 알림. 오류와 urgent는 바로(alert), 나머지는 차례가 되면(status) 화면낭독기가 읽는다.
export default function Notice({ tone, urgent = false, children }: { tone: keyof typeof TONE; urgent?: boolean; children: ReactNode }) {
  return (
    <div role={urgent || tone === 'negative' ? 'alert' : 'status'} className={`break-keep rounded-control px-4 py-3 text-body text-ink ${TONE[tone]}`}>
      {children}
    </div>
  );
}
