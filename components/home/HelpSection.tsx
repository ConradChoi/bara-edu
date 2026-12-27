import Link from 'next/link';
import { ButtonLink, FOCUS } from '@/components/ui/Button';
import { ChevronDownIcon } from '@/components/ui/icons';
import { HOME_FAQ } from '@/data/guide';
import { phoneHref, siteConfig } from '@/data/site-config';

export default function HelpSection() {
  return (
    <div className="mx-auto grid max-w-[1248px] gap-6 px-5 pb-9 pt-[34px] lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-[60px] lg:px-6 lg:pb-[88px] lg:pt-[76px]">
      <section aria-labelledby="home-faq">
        <div className="flex items-center justify-between gap-4 lg:pb-2.5">
          <h2 id="home-faq" className="text-title-m2 text-ink lg:text-title-2">
            자주 묻는 질문
          </h2>
          <Link
            href="/guide#faq"
            aria-label="자주 묻는 질문 더 보기"
            className={`inline-flex min-h-11 items-center rounded-tag text-button text-brand-700 underline underline-offset-4 ${FOCUS}`}
          >
            더 보기
          </Link>
        </div>
        {HOME_FAQ.map((faq) => (
          <details key={faq.question} className="group border-b border-line">
            <summary
              className={`flex min-h-[57px] cursor-pointer list-none items-center justify-between gap-3 rounded-tag py-3.5 text-body-lg font-medium text-ink hover:text-brand-700 lg:text-[18px] [&::-webkit-details-marker]:hidden ${FOCUS}`}
            >
              {faq.question}
              <ChevronDownIcon className="h-5 w-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <p className="break-keep pb-5 text-body text-ink-body lg:text-body-lg">{faq.answer}</p>
          </details>
        ))}
      </section>

      <section aria-labelledby="home-contact" className="rounded-panel border border-line p-[22px] lg:p-8">
        <h2 id="home-contact" className="text-title-3 text-ink">
          고객센터
        </h2>
        <a
          href={phoneHref}
          className={`mt-1 inline-flex min-h-11 items-center rounded-tag text-[28px] font-extrabold tracking-[-0.02em] text-brand-700 hover:underline lg:text-[32px] ${FOCUS}`}
        >
          {siteConfig.phone}
        </a>
        <p className="mt-1 break-keep text-body text-ink-body lg:text-body-lg">{siteConfig.supportHours}</p>
        <div className="mt-4">
          <ButtonLink href="/guide" variant="secondary" size="md">
            신청·환불 안내 보기
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}
