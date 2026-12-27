import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { FOCUS } from '@/components/ui/Button';
import { findTopCategory } from '@/lib/categories';
import { getActiveCategoryTree, getPublicCourses } from '@/lib/supabase/queries';

// 아이콘 선(Figma R4 홈 「바로가기」, 32px 기준). 뜻은 아래 글자가 전하므로 장식이다.
const ICON = {
  all: 'M5.33 5.33h8v8h-8zM18.67 5.33h8v8h-8zM5.33 18.67h8v8h-8zM18.67 18.67h8v8h-8z',
  badge: 'M11.33 18.67 9.33 28 16 24.67 22.67 28l-2-9.33M16 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z',
  laptop: 'M2.67 26h26.66M5.33 6.67h21.34v14.66H5.33z',
  book: 'M16 26.67c4-2.67 8-2.67 12-1.34V6.67C24 5.33 20 5.33 16 8c-4-2.67-8-2.67-12-1.33v18.66c4-1.33 8-1.33 12 1.34ZM16 8v18.67',
  check: 'm12 14.67 2 2 3.33-3.34M12 22h8M8 5.33h16V28H8zM12.67 3.33h6.66v4h-6.66z',
  form: 'M12 14.67h8M12 20h8M6.67 4H20l5.33 5.33V28H6.67z',
  certificate: 'M9.33 12h9.34M9.33 17.33h5.34M22.67 17.33v9.34l-2-1.34-2 1.34v-9.34M4 6.67h24v16H4z',
  question: 'M5.33 6.67h21.34v14.66h-12L8 26.67v-5.34H5.33z',
};

// 분야는 관리자가 등록하므로 이름으로 고르고, 맞는 것이 없으면 책 모양을 쓴다.
const categoryIcon = (name: string) =>
  name.includes('자격') ? ICON.badge : /IT|디지털/.test(name) ? ICON.laptop : ICON.book;

// 공개 강좌가 있는 분야 앞 3개. 조회가 실패하면 있는 만큼만 보여 준다(home.md 11.7).
async function getTopCategories() {
  const [categories, courses] = await Promise.allSettled([getActiveCategoryTree(), getPublicCourses()]);
  for (const result of [categories, courses]) {
    if (result.status === 'fulfilled') continue;
    unstable_rethrow(result.reason);
    console.error('[home] quick links lookup failed', result.reason);
  }
  if (categories.status === 'rejected') return [];
  const all = categories.value;
  const top = all.filter((c) => c.depth === 1);
  if (courses.status === 'rejected') return top.slice(0, 3);
  const used = new Set(courses.value.map((c) => findTopCategory(all, c.categoryId)?.id));
  return top.filter((c) => used.has(c.id)).slice(0, 3);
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
      <ul className="grid grid-cols-4 gap-y-[18px] lg:flex lg:justify-between">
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
              <span className="break-keep">{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
