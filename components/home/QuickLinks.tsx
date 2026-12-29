import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { FOCUS } from '@/components/ui/Button';
import { getActiveCategoryTree } from '@/lib/supabase/queries';

// 아이콘 선(Figma R4 홈 「바로가기」, 32px 기준). 뜻은 아래 글자가 전하므로 장식이다.
const ICON = {
  all: 'M5.33 5.33h8v8h-8zM18.67 5.33h8v8h-8zM5.33 18.67h8v8h-8zM18.67 18.67h8v8h-8z',
  badge: 'M11.33 18.67 9.33 28 16 24.67 22.67 28l-2-9.33M16 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z',
  laptop: 'M2.67 26h26.66M5.33 6.67h21.34v14.66H5.33z',
  book: 'M16 26.67c4-2.67 8-2.67 12-1.34V6.67C24 5.33 20 5.33 16 8c-4-2.67-8-2.67-12-1.33v18.66c4-1.33 8-1.33 12 1.34ZM16 8v18.67',
  people: 'M12 14.67a4.67 4.67 0 1 0 0-9.34 4.67 4.67 0 0 0 0 9.34ZM2.67 26.67c0-5.34 4-8 9.33-8s9.33 2.66 9.33 8M21.33 5.6a4.67 4.67 0 0 1 0 8.8M24.67 19.2c2.93 1.2 4.66 3.6 4.66 7.47',
  candle: 'M16 2.67c2 2.4 3 3.9 3 5.4a3 3 0 0 1-6 0c0-1.5 1-3 3-5.4ZM16 11.07V14M12 14h8v12.67h-8zM6.67 26.67h18.66',
  check: 'm12 14.67 2 2 3.33-3.34M12 22h8M8 5.33h16V28H8zM12.67 3.33h6.66v4h-6.66z',
  form: 'M12 14.67h8M12 20h8M6.67 4H20l5.33 5.33V28H6.67z',
  certificate: 'M9.33 12h9.34M9.33 17.33h5.34M22.67 17.33v9.34l-2-1.34-2 1.34v-9.34M4 6.67h24v16H4z',
  question: 'M5.33 6.67h21.34v14.66h-12L8 26.67v-5.34H5.33z',
};

// 분야는 관리자가 등록하므로 이름으로 고르고, 맞는 것이 없으면 책 모양을 쓴다.
const CATEGORY_ICONS: [RegExp, string][] = [
  [/자격/, ICON.badge],
  [/IT|디지털/, ICON.laptop],
  [/인재(육성|개발|양성)/, ICON.people],
  [/종교/, ICON.candle],
];
const categoryIcon = (name: string) => CATEGORY_ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? ICON.book;

// 최상위 분야 앞 5개(머리글 메뉴와 같은 수). 강좌가 아직 없는 분야도 보여 준다. 조회가 실패하면 분야만 빠진다(home.md 11.7).
const CATEGORY_LIMIT = 5;
async function getTopCategories() {
  try {
    return (await getActiveCategoryTree()).filter((c) => c.depth === 1).slice(0, CATEGORY_LIMIT);
  } catch (err) {
    unstable_rethrow(err);
    console.error('[home] quick links lookup failed', err);
    return [];
  }
}

export default async function QuickLinks() {
  const links = [
    { label: '전체 강좌', href: '/courses', icon: ICON.all },
    ...(await getTopCategories()).map((c) => ({
      label: c.name,
      href: `/courses?category=${c.id}`,
      icon: categoryIcon(c.name),
    })),
    { label: '자가진단', href: '/selfcheck', icon: ICON.check },
    { label: '신청 방법', href: '/guide#apply', icon: ICON.form },
    { label: '수료증', href: '/my?tab=certificates', icon: ICON.certificate },
    { label: '자주 묻는 질문', href: '/guide#faq', icon: ICON.question },
  ];

  return (
    <nav aria-label="바로가기" className="mx-auto max-w-[1248px] px-3.5 pb-2.5 pt-[26px] lg:px-6 lg:pb-7 lg:pt-10">
      <ul className={`grid gap-y-[18px] lg:flex lg:justify-between ${links.length > 8 ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {links.map((link) => (
          <li key={link.href} className="lg:w-[126px]">
            <Link
              href={link.href}
              className={`group flex flex-col items-center gap-1.5 rounded-card text-center text-small text-ink hover:text-brand-700 lg:gap-2.5 lg:text-body-strong ${FOCUS}`}
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-100 lg:h-[72px] lg:w-[72px] lg:rounded-[22px]">
                <svg
                  viewBox="0 0 32 32"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.27}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className="h-[27px] w-[27px] lg:h-8 lg:w-8"
                >
                  <path d={link.icon} />
                </svg>
              </span>
              <span className="max-w-full break-keep [overflow-wrap:anywhere]">{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
