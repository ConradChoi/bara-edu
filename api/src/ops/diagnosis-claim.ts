import { z } from 'zod';
import { reserveIn } from '../auth/rate-limit.js';
import { defineOp } from './registry.js';

// 비회원으로 받은 진단 결과를 로그인한 회원의 계정에 연결한다. 결과 링크만으로는 연결되지 않고,
// 진단할 때 적은 휴대전화 번호나 이메일이 맞아야 한다. 확인 시도는 회원별·결과별로 24시간 동안 제한한다
// (제한 기록의 키는 회원 id·결과 id뿐이고 입력한 연락처는 남기지 않는다).
export type ClaimResult = 'ok' | 'mismatch' | 'locked' | 'taken' | 'not_found';

export const CLAIM_USER_LIMIT = 5;
export const CLAIM_RESULT_LIMIT = 50; // 결과 링크를 아는 사람이 일부러 틀려 본인을 막기 어렵게, 회원별보다 넉넉히 둔다
const DAY = 24 * 3600;

// 010-1234-5678, 010 1234 5678, +82 10-1234-5678, 82 10-1234-5678을 같은 번호로 본다. 숫자가 7개 미만이면 번호로 보지 않는다.
export function phoneKey(raw: string): string | null {
  const text = raw.normalize('NFKC').trim();
  const digits = text.replace(/\D/g, '').replace(/^(00)?820?(?=1\d{8,9}$)/, '0');
  return digits.length >= 7 ? digits : null;
}

const emailKey = (raw: string) => raw.normalize('NFKC').trim().toLowerCase();

export function contactMatches(input: string, phone: string | null, email: string | null): boolean {
  const mail = emailKey(input);
  // 진단 화면은 칸별 형식을 검사하지 않아 휴대전화 칸에 이메일을 적었을 수도 있다
  if (mail.includes('@')) return [email, phone].some((v) => v !== null && emailKey(v) === mail);
  const key = phoneKey(input);
  return key !== null && phone !== null && phoneKey(phone) === key;
}

export const diagnosisClaim = defineOp({
  name: 'diagnosis.claim',
  access: 'service',
  params: z.object({ token: z.string().uuid(), contact: z.string().trim().min(1).max(200) }).strict(),
  async run({ tx, userId }, { token, contact }): Promise<{ result: ClaimResult }> {
    if (!userId) throw new Error('session required');
    // 행을 잠가 두 회원이 동시에 연결해도 한 명만 성공한다
    const found = await tx.query<{ id: string; user_id: string | null; phone: string | null; email: string | null }>(
      'select id, user_id, phone, email from diagnosis_results where access_token = $1 for update',
      [token],
    );
    if (found.rowCount === 0) return { result: 'not_found' };
    const row = found.rows[0];
    if (row.user_id === userId) return { result: 'ok' };
    if (row.user_id !== null) return { result: 'taken' };

    const byUser = await reserveIn(tx, 'diagnosis_claim_user', userId, CLAIM_USER_LIMIT, DAY);
    if (byUser === null) return { result: 'locked' };
    const byResult = await reserveIn(tx, 'diagnosis_claim_result', row.id, CLAIM_RESULT_LIMIT, DAY);
    if (byResult === null) return { result: 'locked' };
    if (!contactMatches(contact, row.phone, row.email)) return { result: 'mismatch' };

    // 맞게 적은 시도는 횟수에 넣지 않는다
    await tx.query('delete from auth.rate_events where id = any($1)', [[byUser, byResult]]);
    await tx.query('update diagnosis_results set user_id = $2, claimed_at = now() where id = $1', [row.id, userId]);
    // 비회원일 때 이 결과에 연결해 낸 강사과정 문의도 함께 본인 것으로 묶는다(탈퇴·기록 지우기 때 함께 처리되도록).
    await tx.query('update diagnosis_leads set user_id = $2 where result_id = $1 and user_id is null', [row.id, userId]);
    return { result: 'ok' };
  },
});
