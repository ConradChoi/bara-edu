import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound, unstable_rethrow } from 'next/navigation';
import ApplyCard, { ApplyAction, getApplyView } from '@/components/courses/ApplyCard';
import QualificationInfo from '@/components/courses/QualificationInfo';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { ButtonLink, FOCUS } from '@/components/ui/Button';
import FactList from '@/components/ui/FactList';
import StatusBadge from '@/components/ui/StatusBadge';
import { phoneHref, siteConfig } from '@/data/site-config';
import { formatDateRangeDisplay, isPastDate } from '@/lib/kst';
import { getRecruitState, RECRUIT_LABEL, RECRUIT_TONE } from '@/lib/recruit';
import { shareDescription } from '@/lib/seo/open-graph';
import {
  getActiveCategoryTree,
  getApprovedSeatsTaken,
  getCourseBySlug,
  getCourseMaterialsForCourse,
  getLegalDocument,
  getMyEnrollmentForCourse,
  getPublicLessonsForCourse,
  type PublicLessonPreview,
} from '@/lib/supabase/queries';
import { createClient } from '@/lib/db/server';
import type { CourseMaterial, CourseScheduleType, LessonMode } from '@/lib/types';

const LESSON_MODE_LABEL: Record<LessonMode, string> = { video: '영상', online: '온라인', offline: '오프라인' };
const SCHEDULE_TYPE_LABEL: Record<CourseScheduleType, string> = { weekday: '평일반', weekend: '주말반', both: '평일+주말반' };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) return { title: '강좌를 찾을 수 없어요 | 바라 평생교육원' };
  // 공유 카드(og:title·og:description)는 Next가 이 title·description으로 채운다(QA M1, 2026-11-29).
  // 여기서 openGraph를 정의하면 공통 이미지(app/opengraph-image.png)가 빠지므로 정의하지 않는다.
  return {
    title: `${course.title} | 바라 평생교육원`,
    // 설명이 비면 undefined → 레이아웃의 사이트 설명으로 돌아간다.
    description: shareDescription(course.description) || undefined,
  };
}

// 환불정책은 관리자가 게시했을 때만 있다. 조회가 실패해도 강좌 화면은 보여 준다(Footer와 같은 규칙).
async function hasRefundPolicy(): Promise<boolean> {
  try {
    return Boolean(await getLegalDocument('refund-policy'));
  } catch (err) {
    unstable_rethrow(err);
    console.error('[course] refund-policy lookup failed', err);
    return false;
  }
}

// "영상 7강, 온라인 1강, 오프라인 1강"
function lessonModeSummary(lessons: PublicLessonPreview[]): string {
  return (Object.keys(LESSON_MODE_LABEL) as LessonMode[])
    .map((mode) => [LESSON_MODE_LABEL[mode], lessons.filter((l) => l.lessonMode === mode).length] as const)
    .filter(([, n]) => n > 0)
    .map(([label, n]) => `${label} ${n}강`)
    .join(', ');
}

function MaterialValue({ material }: { material: CourseMaterial }) {
  return (
    <>
      {material.title}
      {material.publisher && ` (${material.publisher})`}
      {material.purchaseUrl && (
        <>
          {' '}
          <a
            href={material.purchaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${material.title} 구매하기(새 창)`}
            className={`inline-flex min-h-11 items-center rounded-tag text-brand-700 underline underline-offset-2 ${FOCUS}`}
          >
            구매하기
          </a>
        </>
      )}
    </>
  );
}

function PhoneCard() {
  return (
    <div className="flex flex-col items-start gap-1 rounded-panel bg-brand-50 px-[26px] py-[22px]">
      <p className="text-title-4 text-ink">궁금한 점이 있으세요?</p>
      <a href={phoneHref} className={`inline-flex min-h-11 items-center rounded-tag text-title-3 text-brand-700 hover:underline ${FOCUS}`}>
        {siteConfig.phone}
      </a>
      <p className="text-small text-ink-body">{siteConfig.supportHours}</p>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-20 flex-col gap-3 lg:scroll-mt-6 lg:gap-4">
      <h2 className="text-title-m2 text-ink lg:text-title-2">{title}</h2>
      {children}
    </section>
  );
}

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [categories, seatsTaken, myEnrollment, lessons, materials, refundPolicy] = await Promise.all([
    getActiveCategoryTree(),
    getApprovedSeatsTaken([course.id]),
    user ? getMyEnrollmentForCourse(user.id, course.id) : Promise.resolve(null),
    getPublicLessonsForCourse(course.id),
    getCourseMaterialsForCourse(course.id),
    hasRefundPolicy(),
  ]);

  const category = categories.find((c) => c.id === course.categoryId);
  const state = getRecruitState(course, (seatsTaken[course.id] ?? 0) >= course.seats);
  const view = getApplyView({ course, state, enrollment: myEnrollment, isLoggedIn: Boolean(user) });

  const dateRange = formatDateRangeDisplay(course.startDate, course.endDate);
  const size = [
    lessons.length > 0 ? `${lessons.length}강` : null,
    course.totalHours != null ? `총 ${course.totalHours}시간` : null,
  ].filter(Boolean);

  const facts: [string, ReactNode][] = [];
  if (course.instructor) facts.push(['강사', course.instructor]);
  if (size.length > 0) facts.push(['구성', size.join(' · ')]);
  if (lessons.length > 0) facts.push(['수업 방식', lessonModeSummary(lessons)]);
  if (course.scheduleType) facts.push(['수업 요일', SCHEDULE_TYPE_LABEL[course.scheduleType]]);
  facts.push(['정원', `${course.seats}명`]);
  if (dateRange) facts.push([isPastDate(course.endDate) ? '지난 기수' : '수강 기간', dateRange]);

  // 주교재를 앞에 둔다(보조교재끼리는 등록 순서 그대로).
  const sortedMaterials = [...materials].sort((a, b) => Number(b.kind === 'main') - Number(a.kind === 'main'));
  const hasPeople = Boolean(course.instructor) || materials.length > 0;

  const sections = [
    lessons.length > 0 && { id: 'curriculum', label: '커리큘럼' },
    hasPeople && { id: 'materials', label: '강사·교재' },
    course.qualification && { id: 'qualification', label: '자격 안내' },
    { id: 'fee', label: '수강료·환불' },
  ].filter((s) => !!s);

  return (
    <div>
      <div className="mx-auto flex max-w-[1248px] flex-col gap-5 px-5 pb-6 pt-6 lg:px-6 lg:pb-12 lg:pt-8">
        <Breadcrumb
          items={[
            { label: '홈', href: '/' },
            category ? { label: category.name, href: `/courses?category=${category.id}` } : { label: '전체 강좌', href: '/courses' },
            { label: course.title },
          ]}
        />
        <div className="flex max-w-[780px] flex-col items-start gap-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={RECRUIT_TONE[state]}>{RECRUIT_LABEL[state]}</StatusBadge>
            {/* PC는 현재 위치에 분야가 있다 */}
            {category && <span className="text-small text-ink-muted lg:hidden">{category.name}</span>}
            {course.governmentSupport && <StatusBadge tone="neutral">정부지원</StatusBadge>}
          </div>
          <h1 className="break-keep text-title-m1 text-ink lg:text-title-1">{course.title}</h1>
          {course.description && <p className="whitespace-pre-line text-body-lg text-ink-body">{course.description}</p>}
          <div className="w-full pt-2">
            <FactList items={facts} />
          </div>
        </div>
      </div>

      <nav aria-label="강좌 내용 바로가기" className="border-b border-line">
        <ul className="mx-auto flex max-w-[1248px] flex-wrap gap-x-5 px-5 lg:gap-x-9 lg:px-6">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className={`inline-flex min-h-[52px] items-center rounded-tag text-body-strong text-ink-body hover:text-brand-700 hover:underline ${FOCUS}`}
              >
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto flex max-w-[1248px] flex-col gap-11 px-5 pb-10 pt-8 lg:flex-row-reverse lg:justify-between lg:gap-[60px] lg:px-6 lg:pb-24 lg:pt-14">
        <aside aria-label="신청과 문의" className="flex flex-col gap-4 self-stretch lg:sticky lg:top-6 lg:w-[360px] lg:shrink-0 lg:self-start">
          <ApplyCard view={view} fee={course.fee} />
          <div className="hidden lg:block">
            <PhoneCard />
          </div>
        </aside>

        <div className="flex min-w-0 max-w-[780px] flex-1 flex-col gap-11 lg:gap-16">
          {lessons.length > 0 && (
            <Section id="curriculum" title="커리큘럼">
              <p className="text-body text-ink-body">모두 {lessons.length}강이에요.</p>
              <ol>
                {lessons.map((lesson, i) => (
                  <li key={lesson.id} className="flex gap-4 border-b border-line py-4">
                    <span className="w-11 shrink-0 text-body-strong text-brand-700">{i + 1}강</span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="break-words text-body-strong text-ink">{lesson.title}</span>
                      <span className="text-small text-ink-muted">
                        {[LESSON_MODE_LABEL[lesson.lessonMode], lesson.hasQuiz && '퀴즈', lesson.hasAssignment && '과제']
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </Section>
          )}

          {hasPeople && (
            <Section id="materials" title="강사와 교재">
              <div className="rounded-card border border-line px-[22px] py-5">
                {course.instructor && <FactList items={[['강사', course.instructor]]} />}
                {sortedMaterials.map((m) => (
                  <div key={m.id} className="mt-2.5 first:mt-0">
                    <FactList items={[[m.kind === 'main' ? '주교재' : '보조교재', <MaterialValue key={m.id} material={m} />]]} />
                  </div>
                ))}
              </div>
            </Section>
          )}

          {course.qualification && (
            <Section id="qualification" title="자격 안내">
              <QualificationInfo qualification={course.qualification} fee={course.fee} />
            </Section>
          )}

          <Section id="fee" title="수강료와 환불">
            <p className="break-keep text-body-lg text-ink-body">
              수강료는 신청할 때 안내하는 계좌로 입금해요. 신청한 날부터 3일 안에 입금하지 않으면 신청이 자동으로 취소돼요.
            </p>
            {refundPolicy && (
              <div>
                <ButtonLink href="/legal/refund-policy" variant="secondary" size="md">
                  환불정책 보기
                </ButtonLink>
              </div>
            )}
          </Section>

          {/* 모바일은 신청 카드 아래가 아니라 본문 끝에 둔다(Figma 201:380) */}
          <div className="lg:hidden">
            <PhoneCard />
          </div>
        </div>
      </div>

      {view.action && (
        <div data-bottom-bar className="sticky bottom-0 z-10 flex items-center gap-3.5 border-t border-line bg-white px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
          <p className="shrink-0 text-small text-ink-muted">
            수강료
            <strong className="block text-title-4 text-ink">{course.fee.toLocaleString('ko-KR')}원</strong>
          </p>
          <div className="min-w-0 flex-1 break-keep text-center">
            <ApplyAction action={view.action} />
          </div>
        </div>
      )}
    </div>
  );
}
