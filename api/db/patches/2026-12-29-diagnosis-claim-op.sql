-- 운영 DB 패치: 진단 결과 연결을 API 오퍼레이션(diagnosis.claim)으로만 받는다 (2026-12-29)
--
-- 대상: public.claim_diagnosis(uuid) 실행 권한 회수 (api/db/02-schema.sql·03-grants.sql과 동일)
-- 성격: 멱등. 데이터는 바꾸지 않는다. 함수는 지우지 않는다(옛 API가 시작할 때 이 함수가 있는지 확인하므로 되돌리기에 필요하다).
-- 적용: begin; set local role bara_edu_service; <이 파일>; commit;
-- 배포 순서: 이 패치 -> API -> 앱. 적용한 뒤 새 앱이 나갈 때까지는 "연결하지 못했어요"로 끝난다.
-- 롤백: grant execute on function public.claim_diagnosis(uuid) to bara_edu_authenticated;
revoke execute on function public.claim_diagnosis(uuid) from public, bara_edu_anon, bara_edu_authenticated;
