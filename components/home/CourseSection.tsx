import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import CourseCard from '@/components/courses/CourseCard';
import FilterChip from '@/components/courses/FilterChip';
import { buttonClass, ButtonLink, FOCUS } from '@/components/ui/Button';
import { phoneHref } from '@/data/site-config';
import { findTopCategory } from '@/lib/categories';
import { getActiveCategoryTree, getApprovedSeatsTaken, getLessonCounts, getPublicCourses } from '@/lib/supabase/queries';

const COURSE_LIMIT = 5; // PC 3열에서 상담 안내까지 두 줄이 찬다

// 분야를 못 불러오면 분야 단추와 이름만 빠진다.
async function getCategories() {
  try {
    return await getActiveCategoryTree();
  } catch (err) {
    unstable_rethrow(err);
    console.error('[home] category lookup failed', err);
    return [];
  }
}

// 강좌를 못 불러와도 홈 전체를 오류 화면으로 바꾸지 않는다(home.md 11.7, QA Major-1, 2026-11-28).
async function getCourses() {
  try {
    const courses = (await getPublicCourses()).slice(0, COURSE_LIMIT);
    const ids = courses.map((c) => c.id);
    const [seatsTaken, lessonCounts] = await Promise.all([getApprovedSeatsTaken(ids), getLessonCounts(ids)]);
    return { courses, seatsTaken, lessonCounts };
  } catch (err) {
    unstable_rethrow(err);
    console.error('[home] course section failed', err);
    return null;
  }
}

export default async function CourseSection() {
  const [data, categories] = await Promise.all([getCourses(), getCategories()]);

  return (
    <section className="mx-auto flex max-w-[1248px] flex-col gap-4 px-5 pb-8 pt-[30px] lg:gap-6 lg:px-6 lg:pb-[84px] lg:pt-11">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-title-m2 text-ink lg:text-title-2">어떤 강좌를 찾으세요?</h2>
        <Link
          href="/courses"
          className={`hidden min-h-11 items-center rounded-tag text-button text-brand-700 underline underline-offset-4 lg:inline-flex ${FOCUS}`}
        >
          전체 보기
        </Link>
      </div>

      {categories.length > 0 && (
        <nav aria-label="강좌 분야" className="flex flex-wrap gap-2">
          <FilterChip label="전체" href="/courses" active />
          {categories
            .filter((c) => c.depth === 1)
            .map((c) => (
              <FilterChip key={c.id} label={c.name} href={`/courses?category=${c.id}`} />
            ))}
        </nav>
      )}

      {data === null || data.courses.length === 0 ? (
        <p className="py-10 text-center text-body text-ink-body">
          {data === null
            ? '강좌 목록을 잠시 불러오지 못했어요.'
            : '강좌를 준비하고 있어요. 곧 새로운 소식으로 찾아뵐게요.'}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-[18px] py-1 md:grid-cols-2 md:gap-x-6 md:gap-y-12 lg:grid-cols-3">
          {data.courses.map((course) => (
            <li key={course.id}>
              <CourseCard
                course={course}
                categoryName={categories.find((c) => c.id === course.categoryId)?.name}
                topCategoryName={findTopCategory(categories, course.categoryId)?.name}
                isFull={(data.seatsTaken[course.id] ?? 0) >= course.seats}
                lessonCount={data.lessonCounts[course.id]}
                titleAs="h3"
              />
            </li>
          ))}
          <li className="hidden h-[232px] flex-col items-start justify-between rounded-card bg-brand-50 p-8 md:flex">
            <div>
              <h3 className="text-title-m2 text-ink">
                어떤 강좌가 맞을지
                <br />
                고민되세요?
              </h3>
              <p className="mt-2 text-body-lg text-ink-body">전화로 편하게 물어보세요.</p>
            </div>
            <a href={phoneHref} className={buttonClass({ variant: 'secondary', size: 'md' })}>
              전화 상담하기
            </a>
          </li>
        </ul>
      )}

      {/* PC는 제목 옆에 「전체 보기」가 있다. */}
      <div className="lg:hidden">
        <ButtonLink href="/courses" variant="secondary" full>
          전체 강좌 보기
        </ButtonLink>
      </div>
    </section>
  );
}
