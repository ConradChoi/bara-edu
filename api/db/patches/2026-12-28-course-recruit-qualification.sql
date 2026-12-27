-- 운영 DB 패치: 강좌 모집 상태와 자격 정보 (2026-12-28)
--
-- 대상: courses 컬럼 7개, 체크 제약 2개 추가 (api/db/02-schema.sql 끝부분과 동일, 동기화 테스트로 확인)
-- 성격: 멱등. 기존 행은 recruit_status='open', 나머지는 null. 옛 API·옛 앱은 새 컬럼을 쓰지 않으므로 그대로 동작한다.
-- 적용: 한 트랜잭션 안에서 테이블 소유자 역할로 전환한 뒤 실행한다(파일에는 역할 전환을 넣지 않는다).
--       begin; set local role bara_edu_service; <이 파일>; commit;
-- 배포 순서: 이 패치 -> API -> 앱.

alter table courses add column if not exists recruit_status text not null default 'open';
alter table courses add column if not exists next_recruit_note text;
alter table courses add column if not exists qualification_name text;
alter table courses add column if not exists qualification_type text;
alter table courses add column if not exists qualification_number text;
alter table courses add column if not exists qualification_issuer text;
alter table courses add column if not exists qualification_issue_fee integer;

alter table courses drop constraint if exists courses_recruit_status_check;
alter table courses add constraint courses_recruit_status_check check (recruit_status in ('open', 'preparing', 'closed'));
alter table courses drop constraint if exists courses_qualification_check;
alter table courses add constraint courses_qualification_check check (
  num_nonnulls(qualification_name, qualification_type, qualification_number, qualification_issuer) in (0, 4)
  and (qualification_type is null or qualification_type in ('registered', 'certified'))
  and (qualification_issue_fee is null or qualification_issue_fee >= 0)
);
