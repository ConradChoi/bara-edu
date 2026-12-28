import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { LogoMark } from '@/components/ui/Logo';
import { LANDING_NOTE } from '@/data/diagnosis/consent-copy';

export const metadata: Metadata = { title: '도형심리 무료 자가진단 | 바라 평생교육원' };

// F-DIAG-1 진단 랜딩. (public) 레이아웃이 AppHeader/Footer를 자동 적용한다.
export default function DiagnosisLandingPage() {
  return (
    <div className="mx-auto grid max-w-[1248px] items-center gap-8 px-5 pb-12 pt-8 lg:grid-cols-[minmax(0,620px)_minmax(0,1fr)] lg:gap-16 lg:px-6 lg:pb-[104px] lg:pt-[72px]">
      <div className="flex flex-col gap-4">
        <p className="text-body-strong text-brand-700">도형심리 무료 자가진단</p>
        <h1 className="break-keep text-title-m1 text-ink lg:text-title-1">나에게 맞는 과정은 어디부터일까요?</h1>
        <p className="break-keep text-body-lg text-ink-body">6개 영역 30문항에 답하면 지금 단계에 맞는 도형심리 과정을 추천해 드려요.</p>
        <p className="text-body-strong text-ink">약 5분 · 30문항</p>
        {/* 시작 전에 알려 동의하지 않을 사람이 이름을 적기 전에 판단하게 한다(정의서 4.7절). */}
        <p className="break-keep text-body text-ink-body">{LANDING_NOTE}</p>
        <div className="flex flex-col sm:flex-row">
          <ButtonLink href="/selfcheck/start">진단 시작하기</ButtonLink>
        </div>
        <section className="flex flex-col gap-1.5 break-keep rounded-card bg-surface-subtle p-5 text-body text-ink-body">
          <h2 className="text-body-strong text-ink">시작하기 전에 알려 드려요</h2>
          <p>이름과 연락처를 받고, 개인정보와 민감정보 처리 동의를 따로 여쭤봐요. 만 14세 이상만 할 수 있어요.</p>
          <p>임상적 진단이 아니며 자격을 자동으로 판정하지 않습니다.</p>
        </section>
      </div>
      {/* 실제 사진을 받기 전까지 로고 무늬를 둔다. */}
      <div aria-hidden="true" className="relative hidden h-[360px] overflow-hidden rounded-panel bg-brand-100 lg:block">
        <LogoMark className="absolute -bottom-16 -right-12 h-[340px] w-[340px] overflow-visible text-brand-700 opacity-15" />
      </div>
    </div>
  );
}
