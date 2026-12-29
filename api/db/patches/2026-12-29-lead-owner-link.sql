-- 운영 DB 패치: 강사과정 문의를 결과 주인과 잇기 (2026-12-29)
--
-- 대상: public.submit_diagnosis_lead(uuid, text, text, text, boolean) (api/db/02-schema.sql과 동일, 동기화 테스트로 확인),
--       회원의 결과에 이어져 있는데 회원 번호가 없는 문의
-- 성격: 멱등. 함수의 입력·반환 형식은 그대로라 옛 API·옛 앱도 그대로 동작한다. 실행 권한도 유지된다.
-- 적용: begin; set local role bara_edu_service; <이 파일>; commit;
-- 배포 순서: 이 패치 -> API. 앱은 바뀌지 않는다.
-- 롤백: 이전 02-schema.sql의 함수 정의를 다시 실행한다. 이어 준 회원 번호는 되돌리지 않는다.

create or replace function public.submit_diagnosis_lead(
  p_token uuid,
  p_name text,
  p_contact text,
  p_message text,
  p_consent_contact boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result_id uuid;
  v_tier diagnosis_tier;
  v_owner_id uuid;
  v_lead_id uuid;
begin
  if not coalesce(p_consent_contact, false) then
    raise exception 'contact consent required';
  end if;
  if p_name is null or btrim(p_name) = '' or p_contact is null or btrim(p_contact) = '' then
    raise exception 'name and contact required';
  end if;

  -- 결과를 지우는 중이면 끝날 때까지 기다린다(지워졌으면 not found) — 주인 없는 문의가 남지 않게
  select id, recommended_tier, user_id into v_result_id, v_tier, v_owner_id
  from diagnosis_results where access_token = p_token
  for share;
  if not found then
    raise exception 'result not found';
  end if;
  if v_tier <> 'instructor_candidate' then
    raise exception 'lead form not available for this tier';
  end if;

  if exists (
    select 1 from diagnosis_leads where contact = btrim(p_contact) and created_at > now() - interval '5 minutes'
  ) then
    raise exception 'duplicate submission too soon';
  end if;

  -- 로그아웃한 채 낸 문의는 결과 주인의 것으로 묶는다(diagnosis.claim과 같은 기준). 탈퇴·기록 지우기 때 함께 처리된다.
  insert into diagnosis_leads (result_id, user_id, topic, name, contact, message, consent_contact)
  values (v_result_id, coalesce(auth.uid(), v_owner_id), 'instructor_course', btrim(p_name), btrim(p_contact),
          nullif(btrim(coalesce(p_message, '')), ''), true)
  returning id into v_lead_id;

  return v_lead_id;
end;
$$;

update diagnosis_leads l set user_id = r.user_id
  from diagnosis_results r
 where l.result_id = r.id and l.user_id is null and r.user_id is not null;
