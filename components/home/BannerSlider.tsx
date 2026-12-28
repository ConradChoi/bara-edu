'use client';

import { Children, useRef, useState, type ReactNode } from 'react';
import { FOCUS } from '@/components/ui/Button';
import { ChevronRightIcon } from '@/components/ui/icons';

const STEP = `flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink hover:text-brand-700 ${FOCUS}`;

// 옆으로 미는 배너. 저절로 넘어가지 않는다. 단추 없이 손가락으로도 밀 수 있다(CSS scroll-snap).
export default function BannerSlider({ children }: { children: ReactNode }) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const trackRef = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);

  const go = (to: number) => {
    const track = trackRef.current;
    track?.scrollTo({ left: ((to + count) % count) * track.clientWidth });
  };

  return (
    <div role="group" aria-label="배너" className="relative h-full">
      <ul
        ref={trackRef}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] motion-safe:scroll-smooth lg:rounded-panel [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          // 화면 밖 배너의 단추에 초점이 가지 않게 한다.
          <li key={i} inert={i !== index} className="w-full shrink-0 snap-start">
            {slide}
          </li>
        ))}
      </ul>
      {count > 1 && (
        <div className="absolute bottom-3.5 right-5 z-[2] flex items-center rounded-full bg-white lg:bottom-6 lg:left-12 lg:right-auto">
          <button type="button" aria-label="이전 배너" onClick={() => go(index - 1)} className={STEP}>
            <ChevronRightIcon className="h-5 w-5 rotate-180" />
          </button>
          <p aria-live="polite" className="text-small text-ink-body">
            <span aria-hidden="true">
              {index + 1} / {count}
            </span>
            <span className="sr-only">
              배너 {count}개 중 {index + 1}번째
            </span>
          </p>
          <button type="button" aria-label="다음 배너" onClick={() => go(index + 1)} className={STEP}>
            <ChevronRightIcon className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
