import ComingSoon from '@/components/home/ComingSoon';
import CourseSection from '@/components/home/CourseSection';
import DiagnosisCard from '@/components/home/DiagnosisCard';
import HelpSection from '@/components/home/HelpSection';
import SearchForm from '@/components/courses/SearchForm';
import HomeHero from '@/components/home/HomeHero';
import NoticeModal from '@/components/home/NoticeModal';
import QuickLinks from '@/components/home/QuickLinks';
import StepCards from '@/components/ui/StepCards';
import { HOME_STEPS } from '@/data/guide';
import { getHomeBanners } from '@/lib/banners';
import { createClient } from '@/lib/db/server';
import { organizationJsonLd, serializeJsonLd } from '@/lib/seo/organization-jsonld';

// app/page.tsx에서 이 (public) 그룹으로 옮겨왔다 — 홈도 (public)/layout.tsx의 AppHeader
// (세션에 따라 로그인/마이페이지 전환)와 전역 Footer를 상속받아야 하기 때문이다
// (design.md 4.5.1a). 예전에는 이 라우트가 그룹 밖에 있어 로고만 있는 전용 Header를
// 따로 썼고, 어떤 화면에도 법정 표시사항이 있는 Footer가 노출된 적이 없었다.
export default async function RootPage() {
  const isOpen = process.env.NEXT_PUBLIC_IS_OPEN === 'true';

  if (!isOpen) {
    return (
      <>
        <NoticeModal />
        <ComingSoon />
      </>
    );
  }

  const supabase = await createClient();
  const [
    {
      data: { user },
    },
    banners,
  ] = await Promise.all([supabase.auth.getUser(), getHomeBanners()]);

  return (
    <>
      {/* 기관 정보는 홈에만(관리자·인증·noindex 화면에는 넣지 않음). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd()) }}
      />
      <NoticeModal />
      <div className="px-5 pb-3.5 pt-2 lg:hidden">
        <SearchForm placeholder="강좌를 검색해 보세요" />
      </div>
      <HomeHero isLoggedIn={Boolean(user)} banners={banners} />
      <QuickLinks />
      <CourseSection />
      <div className="px-5 pb-9 lg:hidden">
        <DiagnosisCard />
      </div>
      {/* id는 예전 「신청방법」 링크(/#apply-guide)가 오는 자리라 남긴다. */}
      <section id="apply-guide" className="scroll-mt-[60px] bg-surface-subtle lg:scroll-mt-0">
        <div className="mx-auto flex max-w-[1248px] flex-col gap-4 px-5 pb-9 pt-[34px] lg:gap-8 lg:px-6 lg:pb-[76px] lg:pt-[72px]">
          <h2 className="text-title-m2 text-ink lg:text-title-2">신청부터 수료까지</h2>
          <StepCards steps={HOME_STEPS} />
        </div>
      </section>
      <HelpSection />
    </>
  );
}
