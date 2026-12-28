import Link from 'next/link';
import BannerSlide from '@/components/home/BannerSlide';
import BannerSlider from '@/components/home/BannerSlider';
import DiagnosisCard from '@/components/home/DiagnosisCard';
import { ButtonLink, FOCUS } from '@/components/ui/Button';
import type { BannerContent, HomeBanner } from '@/lib/banners';

const SUB_LINK = `inline-flex min-h-11 items-center rounded-tag text-small text-ink-body hover:text-brand-700 hover:underline ${FOCUS}`;

// 관리자가 공개한 배너가 없으면 기본 배너를 보여 준다(renewal-6-search-banner.md).
const DEFAULT_BANNER: BannerContent = {
  title: '배우고 익혀서\n새로운 나를 만들어요',
  body: '자격증부터 IT·디지털, 취미·교양까지\n필요한 배움을 시작하세요.',
  linkLabel: '강좌 둘러보기',
  linkUrl: '/courses',
  imageUrl: null,
};

export default function HomeHero({ isLoggedIn, banners }: { isLoggedIn: boolean; banners: HomeBanner[] }) {
  return (
    <section className="mx-auto max-w-[1248px] lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5 lg:px-6 lg:pt-7">
      {banners.length === 0 ? (
        <BannerSlide banner={DEFAULT_BANNER} heading="h1" />
      ) : (
        <div className="min-w-0">
          {/* 배너 제목은 자주 바뀌므로 화면 제목은 기관 이름으로 둔다. */}
          <h1 className="sr-only">바라 평생교육원</h1>
          <BannerSlider>
            {banners.map((b, i) => (
              <BannerSlide key={b.id} banner={b} heading="h2" priority={i === 0} spaceForControls={banners.length > 1} />
            ))}
          </BannerSlider>
        </div>
      )}

      <div className="hidden flex-col gap-4 lg:flex">
        <div className="flex flex-1 flex-col justify-between gap-3.5 rounded-panel border border-line bg-white p-6 pb-3">
          <h2 className="text-title-3 text-ink">
            {isLoggedIn ? '내 강의실에서' : '로그인하고'}
            <br />
            이어서 배우세요
          </h2>
          {isLoggedIn ? (
            <div className="pb-3">
              <ButtonLink href="/my" full>
                내 강의실로 이동
              </ButtonLink>
            </div>
          ) : (
            <div>
              <ButtonLink href="/sign-in" full>
                로그인
              </ButtonLink>
              <p className="mt-1 flex gap-[18px]">
                <Link href="/sign-up" className={SUB_LINK}>
                  회원가입
                </Link>
                <Link href="/forgot-password" className={SUB_LINK}>
                  비밀번호 찾기
                </Link>
              </p>
            </div>
          )}
        </div>
        <DiagnosisCard />
      </div>
    </section>
  );
}
