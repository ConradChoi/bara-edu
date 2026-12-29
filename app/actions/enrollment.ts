'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { getApprovedSeatsTaken } from '@/lib/supabase/queries';
import { createClient } from '@/lib/db/server';
import { isRecruiting } from '@/lib/recruit';
import { applyEnrollment } from '@/lib/db/enrollment';
import { uploadMemberPhoto } from '@/lib/db/storage';
import { applyNoticeVersion } from '@/data/consent-copy';

const PHOTO_ERROR = { 'too-large': 'photo-too-large', invalid: 'photo-invalid', failed: 'photo-failed' } as const;

export type ApplyError = 'agree-required' | 'notice-changed' | 'conflict' | 'address-required' | 'photo-required' | (typeof PHOTO_ERROR)[keyof typeof PHOTO_ERROR];
export type ApplyState = { error: ApplyError } | null;

// 화면은 그대로 두고 오류만 돌려준다. 바뀐 동의 안내나 저장된 사진이 보이도록 서버에서 그린 부분은 새로 받는다.
// 조회·저장 장애 때는 새로 받지 않는다 — 다시 그리다가 또 실패하면 적은 내용까지 오류 화면으로 바뀐다.
function fail(error: ApplyError, reload = true): ApplyState {
  if (reload) refresh();
  return { error };
}

// 신청 확인 화면(/courses/[slug]/apply)에서 "신청 확정하기" 클릭 시 호출된다.
// 반려/만료(입금기한초과) 건은 기존 행을 pending으로 되돌려 재신청(Q2)한다.
export async function applyToCourse(courseId: string, slug: string, _prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?redirect=/courses/${slug}`);

  // /courses/[slug]/apply는 (public) 그룹이라 proxy.ts의 탈퇴 계정 강제 로그아웃 검사
  // (USER_ROUTE_PREFIXES: /my, /learn만 해당) 대상이 아니다 — 탈퇴 처리 직후에도 아직
  // 만료되지 않은 세션이 남아있다면 이 액션에 도달할 수 있어 별도로 방어한다
  // (security-officer 점검, 2026-08-08).
  const { data: profile, error: profileError } = await supabase.from('profiles').select('status, address, photo_path').eq('id', user.id).maybeSingle();
  // 조회 실패는 탈퇴가 아니다. 신청 화면에 머물러 적은 내용을 지킨다.
  if (profileError) return fail('conflict', false);
  if (profile?.status !== 'active') redirect('/sign-in');

  if (formData.get('agreeTerms') !== 'on' || formData.get('agreePrivacy') !== 'on') {
    return fail('agree-required');
  }

  // 강좌마다 자격증 발급용 추가정보(주소/사진)가 필요한지가 다르다 — 자격과정이 아닌
  // 보수교육·일반교육은 이 정보가 필요 없다(관리자 요청, 2026-08-29). apply 페이지는
  // 렌더링 시점에만 이 값을 확인하므로, 커밋 직전에도 다시 조회해 관리자가 그 사이
  // 설정을 바꿔도 안전하게 반영되도록 한다 — 이후 정원/상태 재검증에도 이 조회를 재사용한다.
  const { data: course, error: courseError } = await supabase
    .from('courses')
    .select('status, seats, requires_certificate_info, recruit_status, end_date')
    .eq('id', courseId)
    .maybeSingle();
  if (courseError) return fail('conflict', false);
  if (!course) redirect(`/courses/${slug}`);

  // 화면을 열어 둔 사이 강좌 설정이나 안내 문구가 바뀌었으면, 보지 않은 문구에 동의한 것으로 기록하지 않는다.
  const noticeVersion = applyNoticeVersion(course!.requires_certificate_info);
  if (formData.get('noticeVersion') !== noticeVersion) return fail('notice-changed');

  // 1) 중복 신청·모집 마감·정원 초과는 사진 업로드와 profiles 갱신보다 먼저 확인한다 — 어차피 거절될 신청이 주소·사진만
  //    저장하고 끝나는 일이 없게 한다(2026-11-25). 여기는 빠른 사전 확인이고, 최종 판단은 아래 3)에서 API가 한다.
  const { data: existing } = await supabase
    .from('enrollments')
    .select('id, status, payment_due_at')
    .eq('user_id', user.id)
    .eq('course_id', courseId)
    .maybeSingle();

  const isOverdue = existing?.status === 'pending' && new Date(existing.payment_due_at) < new Date();
  const isActive = existing && (existing.status === 'approved' || (existing.status === 'pending' && !isOverdue));
  if (isActive) redirect(`/courses/${slug}`);

  if (!['active', 'upcoming'].includes(course!.status) || !isRecruiting(course!.recruit_status, course!.end_date)) redirect(`/courses/${slug}`);
  const seatsTaken = await getApprovedSeatsTaken([courseId]);
  if ((seatsTaken[courseId] ?? 0) >= course!.seats) redirect(`/courses/${slug}`);

  // 2) 주소/사진은 회원당 1회만 받아 재사용한다(관리자 요청, 2026-08-28) — 이미 등록돼
  // 있으면 이번 신청에서 값을 새로 안 보내도 기존 값을 그대로 쓴다.
  let contactSaved = false;
  if (course!.requires_certificate_info) {
    const addressInput = (formData.get('address') as string | null)?.trim();
    const finalAddress = addressInput || profile.address;
    if (!finalAddress) return fail('address-required');

    const photoFile = formData.get('photo') as File | null;
    let photoPath = profile.photo_path;
    if (photoFile && photoFile.size > 0) {
      // 사진 검증(5MB, 실제 매직바이트로 JPEG/PNG/WebP만 — security-officer 점검, 2026-08-28)은
      // uploadMemberPhoto 안에서 업로드 전에 한다.
      const uploaded = await uploadMemberPhoto(photoFile);
      if ('error' in uploaded) return fail(PHOTO_ERROR[uploaded.error]);
      photoPath = uploaded.path;
    }
    if (!photoPath) return fail('photo-required');

    contactSaved = finalAddress !== profile.address || photoPath !== profile.photo_path;
    if (contactSaved) {
      const { error: contactError } = await supabase
        .from('profiles')
        .update({ address: finalAddress, photo_path: photoPath })
        .eq('id', user.id);
      if (contactError) return fail('conflict', false);
    }
  }

  // 3) 최종 검증과 기록: 강좌 행을 잠근 한 트랜잭션에서 중복·모집 상태·정원을 다시 보고 쓴다(동시 신청·그 사이의 마감 반영).
  const outcome = await applyEnrollment(courseId, noticeVersion);
  if (outcome === 'unauthenticated' || outcome === 'inactive') redirect('/sign-in');
  if (outcome === 'conflict' || outcome === 'failed') return fail('conflict', contactSaved);
  if (outcome === 'ok') redirect(`/courses/${slug}/apply/done`);
  // already_active · closed · full · course_not_found 모두 강좌 페이지가 현재 상태를 보여 준다
  redirect(`/courses/${slug}`);
}
