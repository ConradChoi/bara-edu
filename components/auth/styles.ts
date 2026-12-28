import { buttonClass, FOCUS } from '@/components/ui/Button';

// 로그인·가입·비밀번호·2단계 인증 화면이 함께 쓰는 클래스. 새 디자인 기준(renewal-1-foundation.md)만 쓴다.
// 오류 화면과 관리자 화면은 components/error/styles.ts를 쓴다.
const BTN = 'gap-2 aria-disabled:cursor-wait aria-disabled:opacity-80';
export const PRIMARY_BTN = `${buttonClass({ full: true })} ${BTN}`;
export const SECONDARY_BTN = `${buttonClass({ variant: 'secondary', full: true })} ${BTN}`;
export const ACTIONS_CLASS = 'mt-8 flex w-full flex-col gap-3';

// 단독 링크(누르는 곳 44px 이상)와 문장 안 링크.
export const LINK_CLASS = `inline-flex min-h-11 items-center rounded-tag text-body-strong text-brand-700 underline-offset-4 hover:underline ${FOCUS}`;
export const LINK_INLINE_CLASS = `rounded-tag text-brand-700 underline underline-offset-4 ${FOCUS}`;

// 오류 알림 상자, 안내 상자(아이콘 없음).
export const NOTICE = 'flex gap-3 rounded-control bg-negative-soft px-4 py-3 text-body text-ink break-keep';
export const NOTICE_INFO = 'rounded-control bg-surface-subtle px-4 py-3 text-body text-ink-body break-keep';

// 화면 제목. 상태 화면은 위에 원형 아이콘이 있다.
export const PAGE_TITLE_CLASS = 'scroll-mt-20 text-title-m1 text-ink break-keep outline-none lg:text-title-1';
export const STATUS_TITLE_CLASS = `mt-5 ${PAGE_TITLE_CLASS}`;
export const PAGE_DESC_CLASS = 'mt-1.5 text-body text-ink-body break-keep';
export const STATUS_DESC_CLASS = 'mt-3 text-body-lg text-ink-body break-keep';
