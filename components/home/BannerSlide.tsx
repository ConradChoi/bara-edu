import { ButtonLink } from '@/components/ui/Button';
import { LogoMark } from '@/components/ui/Logo';
import type { BannerContent } from '@/lib/banners';

// 홈 배너 한 장. 사진이 없으면 로고 도형을 깐다. 관리자 미리 보기도 이 부품을 쓴다.
export default function BannerSlide({
  banner,
  heading: Heading,
  priority = false,
  spaceForControls = false,
}: {
  banner: BannerContent;
  heading: 'h1' | 'h2' | 'p';
  priority?: boolean;
  // 아래쪽 넘기기 단추와 글이 겹치지 않게 자리를 비운다.
  spaceForControls?: boolean;
}) {
  const { title, body, linkLabel, linkUrl, imageUrl } = banner;
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-surface-banner lg:min-h-[420px] lg:justify-center lg:rounded-panel">
      {!imageUrl && (
        <LogoMark className="absolute overflow-visible text-brand-700 -bottom-12 -right-12 h-[190px] w-[190px] opacity-15 md:h-[300px] md:w-[300px] lg:-bottom-10 lg:-right-8 lg:h-[400px] lg:w-[400px]" />
      )}
      <div
        className={`relative z-[1] flex flex-col items-start gap-3.5 px-5 pt-10 lg:px-12 lg:pt-14 ${imageUrl ? 'pb-6 lg:max-w-[56%]' : 'pb-10'} ${
          spaceForControls ? `lg:pb-[92px] ${imageUrl ? '' : 'pb-20'}` : 'lg:pb-14'
        }`}
      >
        <Heading className="whitespace-pre-line break-keep [overflow-wrap:anywhere] text-[29px] font-extrabold leading-[1.32] tracking-[-0.03em] text-ink lg:text-[38px]">
          {title}
        </Heading>
        {body && <p className="whitespace-pre-line break-keep [overflow-wrap:anywhere] text-body text-ink-body lg:text-[18px]">{body}</p>}
        <div className="pt-2 lg:pt-3">
          <ButtonLink href={linkUrl}>{linkLabel}</ButtonLink>
        </div>
      </div>
      {imageUrl && (
        <div className="relative mt-auto h-[262px] w-full md:h-[340px] lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:h-full lg:w-[58%]">
          {/* 뜻은 제목과 설명이 전하므로 장식으로 둔다. 이미 줄여 저장한 사진이라 next/image를 거치지 않는다. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="" fetchPriority={priority ? 'high' : undefined} loading={priority ? undefined : 'lazy'} className="h-full w-full object-cover" />
          {/* 글이 사진과 겹치는 곳은 바탕색으로 덮어 읽히게 한다. */}
          <div className="absolute inset-0 bg-gradient-to-b from-surface-banner to-transparent to-35% lg:bg-gradient-to-r lg:from-25% lg:to-60%" />
        </div>
      )}
    </div>
  );
}
