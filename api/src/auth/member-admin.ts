import type pg from 'pg';
import { withService, withUser } from '../db/context.js';
import { memoHasPii } from '../ops/admin-profile.js';
import type { Storage } from '../storage/storage.js';
import { LogFailed, lockUserMfaIn } from './mfa.js';
import { lockUserSignupIn } from './tokens.js';

// 관리자의 회원 숨기기·삭제. 계약: docs/02-design/features/bara-edu-lms.admin-member-hide-delete.md

export const DELETE_REASONS = ['spam', 'duplicate', 'member_request', 'other'] as const;
// 회원에게 확인해야 하는 사유: 가입 이메일로 본인 확인을 마쳤다는 표시가 있어야 지운다
export const IDENTITY_REASONS: readonly DeleteReason[] = ['duplicate', 'member_request'];
export type DeleteReason = (typeof DELETE_REASONS)[number];
export class PhotoFailed extends Error {}

const LOG_SQL = 'insert into admin_access_logs (admin_id, target_user_id, action, detail, ip_address) values ($1, $2, $3, $4, $5)';

// 전화번호·이메일이 메모로 남지 않게 정보 수정 메모와 같은 규칙을 쓴다.
export function checkDeleteMemo(reason: DeleteReason, raw: string | null | undefined): { memo: string | null } | { error: string } {
  const memo = (raw ?? '').trim();
  const len = [...memo].length;
  if (reason === 'other' && len < 5) return { error: 'memo_required' };
  if (len > 100) return { error: 'memo_length' };
  if (memo && memoHasPii(memo)) return { error: 'memo_has_pii' };
  return { memo: memo || null };
}

// 관리자 권한(RLS)으로 바꾼다: hidden_at은 관리자가 아니면 트리거가 되돌린다.
export async function setMemberHidden(pool: pg.Pool, adminId: string, memberId: string, hidden: boolean, ip: string | null): Promise<'ok' | 'not_found' | 'target_is_admin'> {
  return withUser(pool, adminId, async (tx) => {
    const r = await tx.query<{ role: string; hidden: boolean }>('select role, hidden_at is not null as hidden from profiles where id = $1 for update', [memberId]);
    if (r.rowCount === 0) return 'not_found';
    if (r.rows[0].role === 'admin') return 'target_is_admin';
    if (r.rows[0].hidden === hidden) return 'ok';
    await tx.query('update profiles set hidden_at = case when $2 then now() end where id = $1', [memberId, hidden]);
    try {
      await tx.query(LOG_SQL, [adminId, memberId, '수정', hidden ? '회원 목록에서 숨김' : '숨김 해제', ip]);
    } catch {
      throw new LogFailed('admin access log insert failed');
    }
    return 'ok';
  });
}

export type DeleteResult = 'ok' | 'not_found' | 'target_is_admin' | 'has_history';

export async function deleteMember(
  pool: pg.Pool,
  storage: Storage,
  input: { adminId: string; memberId: string; reason: DeleteReason; memo: string | null; ip: string | null },
): Promise<DeleteResult> {
  const { adminId, memberId, reason, memo, ip } = input;
  try {
    return await withService(pool, async (tx) => {
      // 락 순서는 탈퇴(withdraw.ts)와 같다: 토큰 -> 가입 시도 -> 사용자 -> mfa_* -> profiles
      await lockUserSignupIn(tx, memberId);
      const u = await tx.query('select 1 from auth.users where id = $1 for update', [memberId]);
      if (u.rowCount === 0) return 'not_found';
      await lockUserMfaIn(tx, memberId);
      // 프로필 잠금 뒤에 신청을 확인한다: 진행 중인 신청(enrollments.apply의 공유 잠금)이 끝나기를 기다렸다가 본다
      const p = await tx.query<{ role: string }>('select role from profiles where id = $1 for update', [memberId]);
      if (p.rows[0]?.role === 'admin') return 'target_is_admin';
      const h = await tx.query<{ has: boolean }>(
        'select exists (select 1 from enrollments where user_id = $1) or exists (select 1 from certificates where user_id = $1) as has',
        [memberId],
      );
      if (h.rows[0].has) return 'has_history';

      // 자가진단은 FK가 set null이라 직접 지운다(주인 없는 민감정보로 남지 않게). 나머지는 auth.users의 cascade로 지워진다.
      // 로그아웃한 채 낸 문의는 회원 번호 없이 결과에만 이어져 있으므로 결과를 지우기 전에 함께 지운다.
      await tx.query(
        'delete from diagnosis_leads where user_id = $1 or (user_id is null and result_id in (select id from diagnosis_results where user_id = $1))',
        [memberId],
      );
      await tx.query('delete from diagnosis_results where user_id = $1', [memberId]);
      await tx.query('delete from auth.users where id = $1', [memberId]);

      const detail = [`reason=${reason}`, ...(IDENTITY_REASONS.includes(reason) ? ['verified=email'] : []), ...(memo ? [`memo=${encodeURIComponent(memo)}`] : [])].join(';');
      try {
        await tx.query(LOG_SQL, [adminId, memberId, '삭제', detail, ip]);
      } catch {
        throw new LogFailed('admin access log insert failed');
      }
      // 회원 행이 사라지면 남은 사진을 찾을 방법이 없으므로, 못 지우면 삭제 전체를 되돌린다
      try {
        await storage.remove(`${memberId}/photo`);
      } catch {
        throw new PhotoFailed('member photo removal failed');
      }
      return 'ok';
    });
  } catch (err) {
    // 접속 기록 등 이 회원이 관리자로 남긴 기록은 FK가 삭제를 막는다
    if ((err as { code?: unknown }).code === '23503') return 'has_history';
    throw err;
  }
}
