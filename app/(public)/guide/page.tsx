import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import FilterChip from '@/components/courses/FilterChip';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { ButtonLink, FOCUS } from '@/components/ui/Button';
import StepCards from '@/components/ui/StepCards';
import { APPLY_STEPS, FAQ, REFUND_STEPS } from '@/data/guide';
import { phoneHref, siteConfig } from '@/data/site-config';
import { hasRefundPolicy } from '@/lib/refund-policy';

export const metadata: Metadata = {
  title: '이용 안내 | 바라 평생교육원',
  description: '바라 평생교육원의 강좌 신청 방법, 자주 묻는 질문, 환불 신청과 문의 방법을 안내해요.',
};

const CONTACT_LINK = `inline-flex min-h-11 items-center rounded-tag text-title-m2 text-brand-700 hover:underline lg:text-title-2 ${FOCUS}`;

// scroll-mt: 1024px 미만은 머리글(60px)이 위에 고정돼 있어 제목이 가려지지 않게 한다.
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-20 flex-col gap-3.5 lg:scroll-mt-8 lg:gap-5">
      <h2 id={`${id}-title`} className="text-title-m2 text-ink lg:text-title-2">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function GuidePage() {
  const showPolicy = await hasRefundPolicy();

  return (
    <div className="mx-auto flex max-w-[1248px] flex-col gap-11 px-5 pb-[52px] pt-7 lg:gap-[72px] lg:px-6 lg:pb-[104px] lg:pt-10">
      <div className="flex flex-col gap-3.5 lg:gap-5">
        <Breadcrumb items={[{ label: '홈', href: '/' }, { label: '이용 안내' }]} />
        <h1 className="text-title-m1 text-ink lg:text-title-1">이용 안내</h1>
        <nav aria-label="이용 안내 바로 이동" className="flex flex-wrap gap-2">
          <FilterChip label="신청 방법" href="#apply" />
          <FilterChip label="질문" href="#faq" />
          <FilterChip label="환불" href="#refund" />
          <FilterChip label="문의" href="#contact" />
        </nav>
      </div>

      <Section id="apply" title="신청 방법">
        <StepCards steps={APPLY_STEPS} />
      </Section>

      <Section id="faq" title="자주 묻는 질문">
        <dl className="border-t border-line">
          {FAQ.map((faq) => (
            <div key={faq.question} className="flex flex-col gap-2 border-b border-line py-[18px] lg:py-6">
              <dt className="break-keep text-title-4 text-ink">{faq.question}</dt>
              <dd className="break-keep text-body-lg text-ink-body">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="refund" title="환불 신청">
        <div className="flex flex-col items-start gap-5 rounded-panel bg-surface-subtle px-[18px] py-5 lg:p-7">
          <ol className="flex flex-col gap-2.5">
            {REFUND_STEPS.map((step, i) => (
              <li key={step} className="flex gap-3 text-body-lg text-ink-body">
                <span aria-hidden="true" className="w-4 shrink-0 font-semibold text-brand-700">
                  {i + 1}
                </span>
                <span className="break-keep">{step}</span>
              </li>
            ))}
          </ol>
          {showPolicy && (
            <ButtonLink href="/legal/refund-policy" variant="secondary" size="md">
              환불정책 보기
            </ButtonLink>
          )}
        </div>
      </Section>

      <Section id="contact" title="문의">
        <div className="grid gap-3 md:grid-cols-2 md:gap-5">
          <div className="flex flex-col items-start gap-1 rounded-panel border border-line px-5 py-[22px] lg:p-7">
            <h3 className="text-body-strong text-ink-body">전화</h3>
            <a href={phoneHref} className={CONTACT_LINK}>
              {siteConfig.phone}
            </a>
            <p className="break-keep text-body text-ink-body">{siteConfig.supportHours}</p>
          </div>
          <div className="flex flex-col items-start gap-1 rounded-panel border border-line px-5 py-[22px] lg:p-7">
            <h3 className="text-body-strong text-ink-body">이메일</h3>
            <a href={`mailto:${siteConfig.email}`} className={CONTACT_LINK}>
              {siteConfig.email}
            </a>
            <p className="break-keep text-body text-ink-body">궁금한 강좌 이름을 함께 적어 주세요.</p>
          </div>
        </div>
      </Section>
    </div>
  );
}
