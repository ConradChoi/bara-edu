import type { Metadata } from 'next';
import Link from 'next/link';
import CourseCard from '@/components/courses/CourseCard';
import FilterChip from '@/components/courses/FilterChip';
import SearchForm from '@/components/courses/SearchForm';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { ButtonLink, FOCUS } from '@/components/ui/Button';
import MenuButton from '@/components/ui/MenuButton';
import { findTopCategory } from '@/lib/categories';
import { cleanKeyword, filterCourses } from '@/lib/course-search';
import { getRecruitState, RECRUIT_FILTERS, type RecruitState } from '@/lib/recruit';
import { getActiveCategoryTree, getApprovedSeatsTaken, getLessonCounts, getPublicCourses } from '@/lib/supabase/queries';

type Search = { q?: string | string[]; category?: string | string[]; recruit?: string | string[] };
type Props = { searchParams: Promise<Search> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const keyword = cleanKeyword((await searchParams).q);
  if (!keyword) return { title: '전체 강좌 | 바라 평생교육원' };
  return { title: `「${keyword}」 검색 결과 | 바라 평생교육원`, robots: { index: false } };
}

const listHref = (keyword: string, category?: string, recruit?: string) => {
  const q = new URLSearchParams();
  if (keyword) q.set('q', keyword);
  if (category) q.set('category', category);
  if (recruit) q.set('recruit', recruit);
  return q.size ? `/courses?${q}` : '/courses';
};

export default async function CoursesPage({ searchParams }: Props) {
  const search = await searchParams;
  const keyword = cleanKeyword(search.q);
  const filter = RECRUIT_FILTERS.find((f) => f.key === search.recruit);

  // 없는 분야(잘못된 주소, 꺼 둔 분야)는 전체로 본다.
  const categories = await getActiveCategoryTree();
  const category = categories.find((c) => c.id === search.category)?.id;
  // 하위 분야로 들어와도 위쪽 분야 단추가 선택돼 보이게 한다.
  const top = findTopCategory(categories, category);

  const courses = filterCourses(await getPublicCourses(category), categories, keyword);
  const ids = courses.map((c) => c.id);
  const [seatsTaken, lessonCounts] = await Promise.all([getApprovedSeatsTaken(ids), getLessonCounts(ids)]);

  const states: RecruitState[] | undefined = filter?.states;
  const cards = courses
    .map((course) => ({ course, isFull: (seatsTaken[course.id] ?? 0) >= course.seats }))
    .filter(({ course, isFull }) => !states || states.includes(getRecruitState(course, isFull)));

  const filterLinks = [{ key: undefined, label: '전체' }, ...RECRUIT_FILTERS];

  return (
    <div className="mx-auto flex max-w-[1248px] flex-col gap-5 px-5 pb-12 pt-6 lg:gap-7 lg:px-6 lg:pb-24 lg:pt-10">
      <Breadcrumb items={[{ label: '홈', href: '/' }, ...(keyword ? [{ label: '전체 강좌', href: '/courses' }, { label: '검색 결과' }] : [{ label: '전체 강좌' }])]} />
      <h1 className="break-words text-title-m1 text-ink lg:text-title-1">{keyword ? `「${keyword}」 검색 결과` : '전체 강좌'}</h1>
      <div className="lg:hidden">
        <SearchForm placeholder="강좌를 검색해 보세요" />
      </div>

      <nav aria-label="강좌 분야" className="flex flex-wrap gap-2">
        <FilterChip label="전체" href={listHref(keyword, undefined, filter?.key)} active={!category} />
        {categories
          .filter((c) => c.depth === 1)
          .map((c) => (
            <FilterChip key={c.id} label={c.name} href={listHref(keyword, c.id, filter?.key)} active={top?.id === c.id} />
          ))}
      </nav>

      <div className="flex items-center justify-between gap-3">
        <p className="text-body-strong text-ink-body">강좌 {cards.length}개</p>
        <div className="relative">
          <MenuButton
            label={`모집 상태: ${filter?.label ?? '전체'}`}
            look="select"
            buttonClassName={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-control border border-line-strong bg-white pl-3.5 pr-2.5 text-small text-ink ${FOCUS}`}
            panelClassName="absolute right-0 top-full z-10 mt-1 w-[180px] rounded-control border border-line bg-white p-1.5 shadow-md"
          >
            <ul>
              {filterLinks.map((f) => (
                <li key={f.label}>
                  <Link
                    href={listHref(keyword, category, f.key)}
                    aria-current={f.key === filter?.key ? 'true' : undefined}
                    className={`flex min-h-11 items-center rounded-tag px-3 text-body hover:bg-brand-50 aria-[current]:font-semibold aria-[current]:text-brand-700 ${FOCUS}`}
                  >
                    {f.label}
                  </Link>
                </li>
              ))}
            </ul>
          </MenuButton>
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-14 text-center">
          <p className="text-title-4 text-ink">{keyword ? '찾는 강좌가 없어요' : '조건에 맞는 강좌가 없어요'}</p>
          <p className="whitespace-pre-line break-keep text-body text-ink-body">
            {keyword ? '낱말을 줄여서 다시 검색하거나\n전체 강좌에서 골라 보세요.' : '다른 분야나 모집 상태를 골라 보세요.'}
          </p>
          {(keyword || category || filter) && (
            <ButtonLink href="/courses" variant="secondary" size="md">
              전체 강좌 보기
            </ButtonLink>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-x-6 md:gap-y-12 lg:grid-cols-3">
          {cards.map(({ course, isFull }) => (
            <li key={course.id}>
              <CourseCard
                course={course}
                categoryName={categories.find((c) => c.id === course.categoryId)?.name}
                topCategoryName={findTopCategory(categories, course.categoryId)?.name}
                isFull={isFull}
                lessonCount={lessonCounts[course.id]}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
