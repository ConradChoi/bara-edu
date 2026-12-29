'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/db/server';
import { claimDiagnosisApi, deleteMyDiagnosisResultApi, submitDiagnosisApi } from '@/lib/db/diagnosis';
import { getLegalDocument } from '@/lib/supabase/queries';
import { DIAGNOSIS_QUESTIONS } from '@/data/diagnosis/questions';
import { RECENT_SUBMIT_COOKIE } from '@/data/diagnosis/config';
import { CURRENT_SENSITIVE_CONSENT_VERSION } from '@/data/diagnosis/consent';

// 도형심리 역량진단(/selfcheck) 학습자·비회원 공용 액션. 채점·판정·게이팅은 전부
// supabase/schema.sql의 SECURITY DEFINER RPC가 서버에서 재검증한다(자격시험 RPC와 동일
// 원칙 — 클라이언트가 계산한 점수·추천 결과는 신뢰하지 않는다).
//
// RECENT_SUBMIT_COOKIE("이 브라우저가 방금 이 토큰을 제출했다"는 신호)는 data/diagnosis/config.ts에
// 정의한다 — 'use server' 파일은 async 함수 외의 값을 export할 수 없어 여기 두면 안 된다.
// 결과 화면이 이 브라우저의 임시 저장 초안을 지울지 정할 때만 쓴다. 결과를 계정에 연결하는 데는 쓰지 않는다.

// 30문항 전부 응답했는지, 값이 0~4 범위인지는 여기서도 한 번 더 확인한다 — RPC도
// 동일하게 검증하지만, 잘못된 요청이면 RPC까지 왕복하지 않고 여기서 바로 되돌린다.
//
// 동의 검사(민감정보 별도 동의, docs/02-design/features/bara-edu-lms.diagnosis-sensitive-consent.md "API 계약" C1)는
// 서버(submit_diagnosis)와 같은 순서로 먼저 한다: ① 개인정보 → ② 민감정보 → 동의 문구 버전.
//  - ①·② 없음 → ?error=consent-required&consent=privacy|sensitive (SC-ERR-CONSENT, consent는 포커스 대상)
//  - 화면이 보낸 버전(숨은 칸 consentSensitiveVersion)이 지금 버전과 다름 → ?error=consent-outdated (SC-ERR-OUTDATED)
//    화면을 열어 둔 사이 새 버전이 배포된 경우다. 서버에 보내는 버전은 항상 CURRENT_SENSITIVE_CONSENT_VERSION이다.
export async function submitDiagnosis(formData: FormData) {
  const name = (formData.get('name') as string | null)?.trim();
  const phone = (formData.get('phone') as string | null)?.trim() || null;
  const email = (formData.get('email') as string | null)?.trim() || null;
  const learningExperience = formData.get('learningExperience') as string | null;
  const certificateLevel = (formData.get('certificateLevel') as string | null)?.trim() || null;
  const consentPrivacy = formData.get('consentPrivacy') === 'on';
  const consentSensitive = formData.get('consentSensitive') === 'on';
  const consentSensitiveVersion = formData.get('consentSensitiveVersion');
  const ageConfirmed = formData.get('ageConfirmed') === 'on';

  if (!consentPrivacy) redirect('/selfcheck/start?error=consent-required&consent=privacy');
  if (!consentSensitive) redirect('/selfcheck/start?error=consent-required&consent=sensitive');
  if (consentSensitiveVersion !== CURRENT_SENSITIVE_CONSENT_VERSION) redirect('/selfcheck/start?error=consent-outdated');

  // 연락처는 휴대전화·이메일 중 최소 1개만 필수(최소수집 원칙, 대표 결정 2026-09-14).
  if (!name || (!phone && !email) || !learningExperience || !ageConfirmed) {
    redirect('/selfcheck/start?error=validation');
  }

  const answers: Record<string, number> = {};
  for (const q of DIAGNOSIS_QUESTIONS) {
    const raw = formData.get(q.code);
    if (raw === null) redirect('/selfcheck/start?error=incomplete');
    const score = Number(raw);
    if (!Number.isInteger(score) || score < 0 || score > 4) redirect('/selfcheck/start?error=validation');
    answers[q.code] = score;
  }

  // 동의 시점의 개인정보처리방침 버전을 스냅샷으로 남긴다(향후 방침이 개정돼도 "그때
  // 무엇에 동의했는지"가 흔들리지 않게) — 게시된 버전이 없으면 null로 둔다.
  const privacyDoc = await getLegalDocument('privacy');

  const result = await submitDiagnosisApi({
    p_name: name,
    p_phone: phone,
    p_email: email,
    p_learning_experience: learningExperience,
    p_certificate_level: certificateLevel,
    p_consent_privacy: consentPrivacy,
    p_consent_privacy_doc_version: privacyDoc?.version ?? null,
    p_consent_sensitive: consentSensitive,
    p_consent_sensitive_version: CURRENT_SENSITIVE_CONSENT_VERSION,
    p_age_confirmed: ageConfirmed,
    p_answers: answers,
  });

  if (!result.ok) {
    if (result.error === 'consent-required') {
      redirect(`/selfcheck/start?error=consent-required${result.consent ? `&consent=${result.consent}` : ''}`);
    }
    redirect(`/selfcheck/start?error=${result.error}`);
  }

  const token = result.accessToken;

  const cookieStore = await cookies();
  cookieStore.set(RECENT_SUBMIT_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24,
  });

  redirect(`/selfcheck/result/${token}`);
}

// 회원이 자기 진단 기록을 지운다(민감정보 동의 철회, API 계약 C2). token은 결과 링크의 access_token을
// 화면이 bind해서 넘긴다. 본인 소유 확인은 DB 함수(user_id = 나)가 한다 — 여기서 따로 조회하지 않는다.
// deleteLeads: 대화상자의 "강사과정 상담 문의도 함께 지우기" 체크(문의가 있는 행에만 보인다).
const MY_DIAGNOSIS = '/my?tab=diagnosis';
export async function deleteMyDiagnosisResult(token: string, formData: FormData) {
  const deleteLeads = formData.get('deleteLeads') === 'on';
  const r = await deleteMyDiagnosisResultApi(token, deleteLeads);
  if (r.ok) redirect(`${MY_DIAGNOSIS}&deleted=1`);
  if (r.reason === 'unauthenticated') redirect(`/sign-in?redirect=${encodeURIComponent(MY_DIAGNOSIS)}`);
  redirect(`${MY_DIAGNOSIS}&deleteError=1`);
}

// 결과 화면의 [이 결과를 내 계정에 연결하기]가 부른다(자동으로 연결하지 않는다). 진단할 때 적은 연락처가 맞아야 연결된다.
// 입력한 연락처는 주소(URL)에 싣지 않는다 — 다시 적게 한다.
export async function claimDiagnosis(token: string, formData: FormData) {
  const back = `/selfcheck/result/${token}`;
  const contact = ((formData.get('contact') as string | null) ?? '').trim();
  if (!contact || contact.length > 200) redirect(`${back}?claimError=${contact ? 'mismatch' : 'empty'}`);
  const result = await claimDiagnosisApi(token, contact);
  if (result === 'unauthenticated') redirect(`/sign-in?redirect=${encodeURIComponent(back)}`);
  if (result === 'mismatch' || result === 'locked' || result === 'failed') redirect(`${back}?claimError=${result}`);
  redirect(back); // ok. taken·not_found는 결과 화면이 스스로 알맞은 안내를 보인다
}

// tier=instructor_candidate일 때만 노출되는 강사과정 관심 문의 폼 제출. tier 재검증은
// submit_diagnosis_lead() RPC가 서버에서 한다(화면 조작으로 다른 tier에서 보내는 경로 차단).
export async function submitDiagnosisLead(token: string, formData: FormData) {
  const name = (formData.get('name') as string | null)?.trim();
  const contact = (formData.get('contact') as string | null)?.trim();
  const message = (formData.get('message') as string | null)?.trim() || null;
  const consentContact = formData.get('consentContact') === 'on';

  if (!name || !contact || !consentContact) {
    redirect(`/selfcheck/result/${token}?leadError=validation`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc('submit_diagnosis_lead', {
    p_token: token,
    p_name: name,
    p_contact: contact,
    p_message: message,
    p_consent_contact: consentContact,
  });
  if (error) redirect(`/selfcheck/result/${token}?leadError=failed`);
  redirect(`/selfcheck/result/${token}?leadSuccess=1`);
}
