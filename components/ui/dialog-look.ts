import { FOCUS } from '@/components/ui/Button';

// 사용자 화면 대화상자의 새 모양. ConfirmDialog·FormDialog에서 look="renewal"일 때만 쓴다(관리자 화면은 예전 모양).
export const DIALOG = 'max-w-[calc(100vw-32px)] rounded-panel border border-line bg-white p-0 text-left shadow-lg backdrop:bg-ink/50';
export const DIALOG_PANEL = 'flex w-[440px] max-w-full flex-col gap-5 p-5 sm:p-7';

const BUTTON = {
  cancel: 'border-brand-200 bg-white text-brand-700 hover:bg-brand-50',
  neutral: 'border-brand-700 bg-brand-700 text-white hover:bg-brand-700/90',
  danger: 'border-negative-strong bg-negative-strong text-white hover:bg-negative-strong/90',
};
export const dialogButton = (kind: keyof typeof BUTTON) =>
  `min-h-[52px] flex-1 cursor-pointer rounded-control border px-4 text-button transition-colors ${BUTTON[kind]} ${FOCUS}`;
