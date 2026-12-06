import { siteConfig } from '@/data/site-config';

export interface NoticeConfig {
  /**
   * 공지 고유 ID
   * 공지 내용을 새로 변경했을 때 ID를 변경(예: notice-2026-02)하면,
   * 이전에 '오늘 하루 보지 않기'를 누른 방문자에게도 새로운 공지가 다시 노출됩니다.
   */
  id: string;

  /** 공지 팝업 활성화 여부 (false로 설정 시 팝업이 노출되지 않습니다) */
  enabled: boolean;

  /**
   * 노출 종료 시각(ISO 8601, KST 오프셋 포함). 이 시각부터는 enabled와 무관하게 숨겨집니다.
   * 기간 연장 시 이 값만 바꾸면 됩니다(같은 공지라면 id는 그대로 둡니다).
   */
  endsAt?: string;

  /** 상단 배지 라벨 (예: '공지사항', '안내', '이벤트' 등) */
  badge?: string;

  /** 공지 팝업 제목 */
  title: string;

  /** 공지 팝업 본문 (줄바꿈 지원) */
  content: string;

  /** 본문 아래 글머리 목록 — 줄이 넘어가도 글머리 뒤로 들여쓰기가 맞춰진다 */
  items?: string[];

  /** 목록 아래 마무리 문구 (예: 문의처) */
  footer?: string;

  /** 바로가기 링크 버튼 (선택 사항) */
  link?: {
    text: string;
    href: string;
    isExternal?: boolean;
  };
}

export const defaultNoticeConfig: NoticeConfig = {
  // 이관 완료·안정화 안내(대표 요청, 2026-11-29). 12월 5일(토)까지였다가 대표 요청(2026-12-06)으로 12월 15일(화)까지 연장
  // → 12-16 00:00 KST부터 자동으로 숨김. 같은 공지의 기간 연장이라 id는 그대로 둔다.
  // 문의는 평일 낮에만 받으므로 처리 속도("바로")는 약속하지 않는다(QA M-1).
  // 12-16 이후 enabled:false로 정리(닫힌 dialog가 HTML에 남음, QA m-5). 홈을 ComingSoon으로 롤백할 때도 끈다(QA m-4).
  // 이전 공지(v4, 이전 작업 예고)와 내용이 달라 id를 바꿨다 — 그때 '오늘 하루 보지 않기'를 누른 방문자에게도 다시 뜬다.
  id: 'notice-2026-migration-stabilization-v1',
  enabled: true,
  endsAt: '2026-12-16T00:00:00+09:00',
  badge: '공지사항',
  title: '시스템 이전 완료 및 안정화 안내',
  content:
    '더 안정적인 서비스를 위한 시스템 이전 작업을 마쳤습니다. 지금은 안정화 기간으로, 이용 중 불편을 알려 주시면 확인해 도와 드릴게요.',
  items: [
    '안정화 기간: 2026년 12월 15일(화)까지',
    '화면이 이상하면 새로고침해 주시고, 로그인이 풀렸다면 다시 로그인해 주세요.',
    '그래도 문제가 있으면 아래 연락처로 알려 주세요.',
  ],
  footer: `문의: ${siteConfig.phone}\n${siteConfig.supportHours}`,
};
