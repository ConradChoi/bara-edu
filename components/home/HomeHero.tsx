import Link from 'next/link';
import DiagnosisCard from '@/components/home/DiagnosisCard';
import { ButtonLink, FOCUS } from '@/components/ui/Button';
import { LogoMark } from '@/components/ui/Logo';

const SUB_LINK = `inline-flex min-h-11 items-center rounded-tag text-small text-ink-body hover:text-brand-700 hover:underline ${FOCUS}`;

// 배너의 그림은 실제 사진이 준비되기 전까지 로고 도형이다(renewal-3-home-guide.md).
export default function HomeHero({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <section className="mx-auto max-w-[1248px] lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-5 lg:px-6 lg:pt-7">
      <div className="relative flex items-center overflow-hidden bg-surface-banner px-5 py-10 lg:min-h-[420px] lg:rounded-panel lg:px-12 lg:py-14">
        <LogoMark className="absolute overflow-visible text-brand-700 -bottom-12 -right-12 h-[190px] w-[190px] opacity-15 md:h-[300px] md:w-[300px] lg:-bottom-10 lg:-right-8 lg:h-[400px] lg:w-[400px]" />
        <div className="relative flex flex-col items-start gap-3.5">
          <h1 className="text-[29px] font-extrabold leading-[1.32] tracking-[-0.03em] text-ink lg:text-[38px]">
            배우고 익혀서
            <br />
            새로운 나를 만들어요
          </h1>
          <p className="break-keep text-body text-ink-body lg:text-[18px]">
            자격증부터 IT·디지털, 취미·교양까지
            <br />
            필요한 배움을 시작하세요.
          </p>
          <div className="pt-2 lg:pt-3">
            <ButtonLink href="/courses">강좌 둘러보기</ButtonLink>
          </div>
        </div>
      </div>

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
