export function LogoMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 35 35" fill="none" aria-hidden="true" className={className}>
      <circle cx="14.583" cy="14.583" r="13.49" stroke="currentColor" strokeWidth="2.55" />
      <path d="M14.583 14.583h18.959v18.959H14.583z" stroke="currentColor" strokeWidth="2.55" />
      <path d="M14.583 14.583h13.49a13.49 13.49 0 0 1-13.49 13.49z" fill="currentColor" />
    </svg>
  );
}

// 로고(원·네모 심볼 + 이름). 링크는 쓰는 쪽에서 감싼다 — 오류 화면은 next/link가 아닌 일반 <a>를 쓴다.
export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2 text-brand-700 lg:gap-[11px]">
      <LogoMark className="h-[27px] w-[27px] shrink-0 lg:h-[35px] lg:w-[35px]" />
      <span className="whitespace-nowrap text-[19px] font-extrabold leading-[1.2] tracking-[-0.03em] lg:text-[25px]">
        바라 평생교육원
      </span>
    </span>
  );
}
