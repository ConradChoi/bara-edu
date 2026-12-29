import { z } from 'zod';
import type { Tx } from '../db/context.js';

// 동의한 시각과 문서 버전 기록. 설계: docs/02-design/features/bara-edu-lms.privacy-hardening.md
export const noticeVersion = z.string().regex(/^[a-z0-9-]{1,40}$/);
export const signupConsent = z.object({ ageConfirmed: z.literal(true), noticeVersion }).strict();
export type SignupConsent = z.infer<typeof signupConsent>;

type Versions = { terms: number | null; privacy: number | null; refund: number | null };

// 지금 게시 중인 문서 버전. 화면이 보낸 값을 믿지 않고 DB에서 읽는다.
async function publishedVersionsIn(tx: Tx): Promise<Versions> {
  const r = await tx.query<{ slug: string; version: number }>(
    "select slug, max(version)::int as version from legal_documents where is_published and slug in ('terms', 'privacy', 'refund-policy') group by slug",
  );
  const of = (slug: string) => r.rows.find((x) => x.slug === slug)?.version ?? null;
  return { terms: of('terms'), privacy: of('privacy'), refund: of('refund-policy') };
}

// 가입 시도에 붙여 두는 값. 이메일 확인을 마치기 전에는 동의 기록을 만들지 않는다.
export async function attemptConsentIn(tx: Tx, consent: SignupConsent | undefined): Promise<string | null> {
  if (!consent) return null;
  const v = await publishedVersionsIn(tx);
  return JSON.stringify({ notice: consent.noticeVersion, terms: v.terms, privacy: v.privacy });
}

// 확정한 시도의 동의를 기록으로 옮긴다. 동의 시각은 확정한 때가 아니라 가입 화면에서 동의한 때(시도를 만든 때)다.
// 동의가 없는 시도(이 기능 전에 만든 것)는 아무것도 남기지 않는다.
export async function recordSignupConsentIn(tx: Tx, attemptId: string): Promise<void> {
  await tx.query(
    `insert into auth.consent_records (user_id, kind, notice_version, terms_version, privacy_version, age_confirmed, agreed_at)
     select user_id, 'signup', consent->>'notice', (consent->>'terms')::int, (consent->>'privacy')::int, true, created_at
       from auth.signup_attempts where id = $1 and consent is not null`,
    [attemptId],
  );
}

export async function recordEnrollmentConsentIn(tx: Tx, userId: string, courseId: string, notice: string): Promise<void> {
  const v = await publishedVersionsIn(tx);
  await tx.query(
    `insert into auth.consent_records (user_id, kind, course_id, notice_version, terms_version, privacy_version, refund_version)
     values ($1, 'enrollment', $2, $3, $4, $5, $6)`,
    [userId, courseId, notice, v.terms, v.privacy, v.refund],
  );
}
