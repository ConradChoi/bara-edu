// 진도·점수 막대. 숫자는 늘 옆에 글자로 함께 적으므로 막대는 장식으로 둔다.
export default function ProgressBar({ value }: { value: number }) {
  return (
    <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-brand-100 print:border print:border-line">
      <div className="h-full rounded-full bg-brand-700 print:[print-color-adjust:exact]" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
