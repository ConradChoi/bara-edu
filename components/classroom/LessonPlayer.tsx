import type { ReactNode } from 'react';
import { buttonClass, FOCUS } from '@/components/ui/Button';
import { formatKstDateTime } from '@/lib/kst';
import { getYoutubeEmbed } from '@/lib/youtube';
import type { Lesson } from '@/lib/types';

// F-LRN-2: 강의 방식(lessonMode)별로 다르게 보여준다.
// - video(기본): 외부 링크 임베드(업로드 아님). 인식되는 YouTube 링크만 iframe, 그 외엔 새 창 링크로 폴백.
// - online: 실시간 화상수업 참여 링크(+선택 일시)를 버튼으로 안내.
// - offline: 장소명/주소를 안내 텍스트로 보여준다(둘 다 선택 입력이라 비어있을 수 있음).
export default function LessonPlayer({
  title,
  lessonMode,
  videoUrl,
  onlineMeetingUrl,
  onlineScheduledAt,
  offlineLocationName,
  offlineAddress,
}: Pick<
  Lesson,
  'title' | 'lessonMode' | 'videoUrl' | 'onlineMeetingUrl' | 'onlineScheduledAt' | 'offlineLocationName' | 'offlineAddress'
>) {
  if (lessonMode === 'online') {
    return (
      <Panel>
        <p className="text-title-4 text-ink">온라인 수업이에요</p>
        {onlineScheduledAt && <p>{formatKstDateTime(onlineScheduledAt)}</p>}
        {onlineMeetingUrl ? (
          <a href={onlineMeetingUrl} target="_blank" rel="noreferrer" className={buttonClass()}>
            온라인 수업 참여하기
            <span className="sr-only">, 새 창에서 열려요</span>
          </a>
        ) : (
          <p>아직 참여 링크가 등록되지 않았어요</p>
        )}
      </Panel>
    );
  }

  if (lessonMode === 'offline') {
    return (
      <Panel>
        <p className="text-title-4 text-ink">오프라인 수업이에요</p>
        {offlineLocationName && <p>{offlineLocationName}</p>}
        {offlineAddress && <p>{offlineAddress}</p>}
        {!offlineLocationName && !offlineAddress && <p>자세한 장소는 따로 알려 드려요</p>}
      </Panel>
    );
  }

  const embed = getYoutubeEmbed(videoUrl);
  if (!embed) {
    return (
      <Panel>
        <p>등록된 영상이 없어요</p>
      </Panel>
    );
  }

  if (embed.kind === 'embed') {
    return (
      <div className="aspect-video overflow-hidden bg-ink lg:rounded-card">
        <iframe
          src={embed.src}
          title={`강의 영상: ${title}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    );
  }

  return (
    <Panel>
      <p>이 영상은 여기서 바로 재생할 수 없어요</p>
      <a
        href={embed.url}
        target="_blank"
        rel="noreferrer"
        className={`inline-flex min-h-11 items-center rounded-tag text-body-strong text-brand-700 underline underline-offset-4 ${FOCUS}`}
      >
        새 창에서 보기
      </a>
    </Panel>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[210px] flex-col items-center justify-center gap-3 break-keep bg-surface-subtle px-5 py-10 text-center text-body text-ink-body lg:min-h-[320px] lg:rounded-card">
      {children}
    </div>
  );
}
