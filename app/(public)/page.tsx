import ApplyGuideSection from '@/components/home/ApplyGuideSection';
import BrandIntroSection from '@/components/home/BrandIntroSection';
import ComingSoon from '@/components/home/ComingSoon';
import CategorySection from '@/components/home/CategorySection';
import ContactSection from '@/components/home/ContactSection';
import CourseSection from '@/components/home/CourseSection';
import DiagnosisBanner from '@/components/home/DiagnosisBanner';
import HeroBanner from '@/components/home/HeroBanner';
import NoticeModal from '@/components/home/NoticeModal';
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
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      {/* 기관 정보는 홈에만(관리자·인증·noindex 화면에는 넣지 않음). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd()) }}
      />
      <NoticeModal />
      <HeroBanner isLoggedIn={Boolean(user)} />
      <DiagnosisBanner />
      <CategorySection />
      <CourseSection />
      <ApplyGuideSection />
      <BrandIntroSection />
      <ContactSection />
    </>
  );
}
