-- 운영 DB 패치: 회원 목록에서 숨기기 (2026-12-29)
--
-- 대상: profiles.hidden_at 칸, admin_access_logs.target_user_id의 FK 제거(회원을 지워도 기록에 회원 번호 유지), protect_profile_privileged_columns() (api/db/02-schema.sql과 동일, 동기화 테스트로 확인)
-- 성격: 멱등. 새 칸만 만들고, 관리자가 아니면 그 칸을 바꾸지 못하게 한다. 옛 API·옛 앱은 그대로 동작한다.
-- 적용: begin; set local role bara_edu_service; <이 파일>; commit;
-- 배포 순서: 이 패치 -> API -> 앱.
-- 적용 뒤 확인: admin_access_logs의 FK가 admin_id 하나만 남아야 한다(이름이 다르면 오류 없이 넘어간다).
-- 롤백: 필요 없다(쓰지 않으면 비어 있는 칸이다).

alter table profiles add column if not exists hidden_at timestamptz;

alter table admin_access_logs drop constraint if exists admin_access_logs_target_user_id_fkey;

create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if not is_admin() then
    new.role := old.role;
    new.hidden_at := old.hidden_at;
    if old.status = 'active' and new.status = 'withdrawn' then
      -- 탈퇴 전환: withdraw()가 name/phone/email을 익명화 값으로 바꾸는 것을 허용한다.
      null;
    else
      new.status := old.status;
      new.withdrawn_at := old.withdrawn_at;
      new.email := old.email;
    end if;

    if new.photo_path is not null and new.photo_path <> (auth.uid()::text || '/photo') then
      new.photo_path := old.photo_path;
    end if;
  end if;
  return new;
end;
$$;
