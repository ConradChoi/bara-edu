// 회원 삭제 창의 사유와 안내 문구. 사유 값은 API(api/src/auth/member-admin.ts DELETE_REASONS)와 같다.
export const DELETE_REASONS = [
  { value: 'spam', label: '스팸성 가입' },
  { value: 'duplicate', label: '중복 가입' },
  { value: 'member_request', label: '회원 요청' },
  { value: 'other', label: '기타' },
] as const;
export type DeleteReason = (typeof DELETE_REASONS)[number]['value'];
export const isDeleteReason = (v: unknown): v is DeleteReason => DELETE_REASONS.some((r) => r.value === v);

// 가입 이메일로 본인 확인을 마쳐야 지울 수 있는 사유(API IDENTITY_REASONS와 같다)
export const needsIdentity = (reason: string) => reason === 'duplicate' || reason === 'member_request';

const LEAVE = '회원이 삭제를 원하면 마이페이지의 회원 탈퇴를 안내해 주세요.';
export const HAS_HISTORY = `신청·수료 기록이 있어 삭제할 수 없어요. ${LEAVE}`;

export const MEMBER_ERROR: Record<string, string> = {
  reason: '삭제 사유를 골라 주세요.',
  memo_required: '기타를 고르면 메모를 5자 이상 적어 주세요.',
  memo_length: '메모는 100자 이하로 적어 주세요.',
  memo_has_pii: '메모에 전화번호·이메일처럼 보이는 내용은 적을 수 없어요.',
  not_checked: '가입 이메일로 본인 확인을 마친 뒤 체크해 주세요.',
  has_history: `신청·수료 기록이나 관리자로 일한 기록이 있어 삭제할 수 없어요. ${LEAVE}`,
  target_is_admin: '관리자 계정은 숨기거나 삭제할 수 없어요.',
  not_found: '이미 삭제된 회원이에요. 목록을 새로고침해 주세요.',
  photo_failed: '회원 사진을 지우지 못해 삭제하지 않았어요. 잠시 후 다시 시도해 주세요.',
  log_failed: '처리 기록을 남기지 못해 바꾸지 않았어요. 잠시 후 다시 시도해 주세요.',
  failed: '처리하지 못했어요. 목록을 새로고침해 상태를 확인한 뒤 다시 시도해 주세요.',
};
export const memberError = (reason: string) => MEMBER_ERROR[reason] ?? MEMBER_ERROR.failed;

export const MEMBER_DONE: Record<string, string> = {
  hidden: '회원을 목록에서 숨겼어요. 상태에서 「숨긴 회원」을 고르면 다시 볼 수 있어요.',
  shown: '숨김을 해제했어요. 이제 회원 목록에 보여요.',
  deleted: '회원을 삭제했어요.',
};

export type MemberFilter = 'all' | 'active' | 'withdrawn' | 'hidden';
export const memberFilter = (v: unknown): MemberFilter => (v === 'active' || v === 'withdrawn' || v === 'hidden' ? v : 'all');
export type MemberListView = { q: string; status: MemberFilter };

export function memberListUrl(view: MemberListView, extra: Record<string, string> = {}): string {
  const p = new URLSearchParams({ ...(view.q ? { q: view.q } : {}), ...(view.status !== 'all' ? { status: view.status } : {}), ...extra });
  return `/admin/members${p.size ? `?${p}` : ''}`;
}
