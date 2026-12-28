// 리뉴얼 아이콘(Figma R5 디자인 시스템). 뜻은 옆 글자나 버튼 이름이 전하므로 모두 장식으로 둔다.
type IconProps = { className?: string };

const BASE = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export function UserIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M4 21c0-5 3.5-7 8-7s8 2 8 7" />
      <circle cx="12" cy="8" r="4" />
    </svg>
  );
}

export function MenuIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg {...BASE} strokeWidth={2} className={className}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function CloseIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg {...BASE} strokeWidth={2} className={className}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg {...BASE} strokeWidth={2} className={className}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function SearchIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg {...BASE} strokeWidth={2} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}

export function ChevronRightIcon({ className = 'h-6 w-6' }: IconProps) {
  return (
    <svg {...BASE} strokeWidth={2} className={className}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
