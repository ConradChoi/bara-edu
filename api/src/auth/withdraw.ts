import { randomBytes } from 'node:crypto';
import type pg from 'pg';
import { withService, type Tx } from '../db/context.js';
import { hashPassword } from './passwords.js';
import { invalidateEmailTokensIn, lockUserSignupIn } from './tokens.js';
import { revokeAllSessionsIn } from './sessions.js';
import { clearUserMfaIn, lockUserMfaIn } from './mfa.js';

// 학습 이력 파기 대상(회원 본인 행만). 거래(enrollments)·수료(certificates)는 법정 보존이라 지우지 않는다.
const DELETE_TABLES = ['progress', 'quiz_submissions', 'assignment_submissions', 'course_exam_submissions', 'course_exam_attempt_resets'];

// 진단 결과를 profiles보다 먼저 잠근다: 문의 접수(submit_diagnosis_lead)와 diagnosis.claim이 결과 -> profiles(FK) 순서라 같은 방향이어야
// 서로 기다리지 않는다. 접수 중인 문의는 끝나기를 기다렸다가 deleteDiagnosisIn이 함께 지운다.
export async function lockDiagnosisIn(tx: Tx, userId: string): Promise<void> {
  await tx.query('select 1 from diagnosis_results where user_id = $1 order by id for update', [userId]);
}

// 회원의 자가진단 결과(응답은 FK cascade)와 강사과정 문의를 지운다. 탈퇴와 관리자 삭제가 함께 쓴다.
// 로그아웃한 채 낸 문의는 회원 번호 없이 결과에만 이어져 있으므로 결과보다 먼저 지운다.
export async function deleteDiagnosisIn(tx: Tx, userId: string): Promise<void> {
  await tx.query(
    'delete from diagnosis_leads where user_id = $1 or (user_id is null and result_id in (select id from diagnosis_results where user_id = $1))',
    [userId],
  );
  await tx.query('delete from diagnosis_results where user_id = $1', [userId]);
}

export type WithdrawInput = { reason: string; detail: string | null };
export type WithdrawResult = 'ok' | 'active_enrollment' | 'not_found';

// 진행 중 수강: 입금 기한이 남은 입금 대기, 또는 승인됐는데 강의가 없거나 전부 완료하지 않은 강좌.
const ACTIVE_ENROLLMENT_SQL = `
  select exists (
    select 1 from enrollments e
     where e.user_id = $1
       and (
         (e.status = 'pending' and e.payment_due_at >= now())
         or (e.status = 'approved' and (
           not exists (select 1 from lessons l where l.course_id = e.course_id)
           or exists (
             select 1 from lessons l
              where l.course_id = e.course_id
                and not exists (select 1 from progress p where p.user_id = e.user_id and p.lesson_id = l.id and p.completed_at is not null)
           )
         ))
       )
  ) as blocked`;

// 탈퇴의 DB 부분을 한 트랜잭션으로 처리한다 — 중간에 실패하면 전부 롤백되어 반쯤 탈퇴된 상태가 남지 않는다.
// 사진(S3) 삭제는 호출한 쪽이 커밋 뒤에 한다.
export async function withdrawAccount(pool: pg.Pool, userId: string, input: WithdrawInput): Promise<WithdrawResult> {
  // bcrypt는 느리므로 트랜잭션(행 잠금) 밖에서 미리 계산한다
  const hash = await hashPassword(randomBytes(32).toString('base64url'));
  const anonymizedEmail = `withdrawn+${userId}@deleted.invalid`;
  return withService(pool, async (tx) => {
    // 락 순서: 이메일 토큰 -> 가입 시도 -> 사용자 -> profiles (가입 확정·resetPassword와 같은 방향)
    await lockUserSignupIn(tx, userId);
    // 같은 회원의 동시 탈퇴 요청을 직렬화한다
    const locked = await tx.query('select 1 from auth.users where id = $1 for update', [userId]);
    if (locked.rowCount === 0) return 'not_found';

    // 락 순서: 사용자 -> mfa_* -> 진단 결과 -> profiles. 지우는 것은 진행 중 수강 확인 뒤(그 전에 끝나면 이 트랜잭션은 아무것도 바꾸지 않고 커밋된다).
    await lockUserMfaIn(tx, userId);

    await lockDiagnosisIn(tx, userId);

    // 프로필 행을 잠가 둔다: enrollments.apply가 profiles를 FOR SHARE로 읽으므로, 이미 신청이 진행 중이면 그 커밋을 기다린 뒤
    // 아래 진행 중 수강 확인에 그 신청이 보이고, 반대로 탈퇴가 먼저면 신청이 탈퇴 후 상태(inactive)를 본다.
    await tx.query('select 1 from profiles where id = $1 for update', [userId]);

    if ((await tx.query<{ blocked: boolean }>(ACTIVE_ENROLLMENT_SQL, [userId])).rows[0].blocked) return 'active_enrollment';

    for (const t of DELETE_TABLES) await tx.query(`delete from "${t}" where user_id = $1`, [userId]);
    // 자가진단 결과는 행째 지운다(응답·점수·동의 기록 포함, 응답은 FK cascade). 이름·연락처만 비우면 user_id로 계속 이어지는
    // 가명 민감정보가 남는다(대표 결정 2026-11-26, 민감정보 동의 기획 Q2).
    await deleteDiagnosisIn(tx, userId);

    await tx.query(
      "update auth.users set email = $2, encrypted_password = $3, raw_user_meta_data = '{}'::jsonb, updated_at = now() where id = $1",
      [userId, anonymizedEmail, hash],
    );
    await invalidateEmailTokensIn(tx, userId);
    await tx.query('delete from auth.signup_attempts where user_id = $1', [userId]); // 이름·연락처·비밀번호 해시 파기
    // 가입 동의 기록은 지운다. 수강 신청 동의는 거래 기록(enrollments)과 함께 남긴다.
    await tx.query("delete from auth.consent_records where user_id = $1 and kind = 'signup'", [userId]);

    // profiles.email은 auth.users.email의 복제본이라 같은 값으로 맞춘다
    await tx.query(
      `update profiles
          set name = '탈퇴한 회원', phone = null, email = $2, address = null, photo_path = null,
              status = 'withdrawn', withdrawn_at = now(), withdrawal_reason = $3, withdrawal_reason_detail = $4
        where id = $1 and status = 'active'`,
      [userId, anonymizedEmail, input.reason, input.detail],
    );
    // 2단계 인증 데이터(등록·대기·복구 코드·대기표·등록 코드)와 계정 이력을 함께 지운다(기획서 2.7.4). auth.users 행은 남으므로 cascade로는 지워지지 않는다.
    await clearUserMfaIn(tx, userId);
    await tx.query('delete from auth.mfa_account_state where user_id = $1', [userId]);
    await tx.query("delete from auth.rate_events where key = $1 and bucket like 'mfa-%'", [userId]);
    await revokeAllSessionsIn(tx, userId);
    return 'ok';
  });
}
