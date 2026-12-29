-- 운영 DB 패치: 동의 기록 (2026-12-29)
--
-- 대상: auth.signup_attempts.consent 칸, auth.consent_records 표 (api/db/01-auth.sql과 동일, 동기화 테스트로 확인)
-- 성격: 멱등. 새 칸과 새 표만 만든다. 옛 API·옛 앱은 쓰지 않으므로 그대로 동작한다.
-- 적용: begin; set local role bara_edu_service; <이 파일>; commit;
-- 배포 순서: 이 패치 -> API -> 앱.
-- 롤백: drop table if exists auth.consent_records; alter table auth.signup_attempts drop column if exists consent;  (동의 기록이 지워진다)

-- ===== 동의 기록 시작 (2026-12-29) =====
-- 가입·수강 신청 때 동의한 시각과 문서 버전. 설계: docs/02-design/features/bara-edu-lms.privacy-hardening.md
-- 웹 역할에는 권한을 주지 않는다(서비스 역할만 읽고 쓴다). 가입 동의는 탈퇴 때 지우고, 신청 동의는 거래 기록과 함께 남긴다.
alter table auth.signup_attempts add column if not exists consent jsonb;

create table if not exists auth.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('signup', 'enrollment')),
  course_id uuid,
  notice_version text not null check (char_length(notice_version) between 1 and 40),
  terms_version integer,
  privacy_version integer,
  refund_version integer,
  age_confirmed boolean,
  agreed_at timestamptz not null default now(),
  constraint consent_records_shape_check check (
    (kind = 'signup' and course_id is null and age_confirmed is true)
    or (kind = 'enrollment' and course_id is not null)
  )
);
create index if not exists consent_records_user_idx on auth.consent_records (user_id, agreed_at);
-- ===== 동의 기록 끝 =====
