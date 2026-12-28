-- 운영 DB 패치: 홈 배너 (2026-12-28)
--
-- 대상: home_banners 표와 정책 4개, 웹 역할 권한 (api/db/02-schema.sql 끝부분과 동일, 동기화 테스트로 확인)
-- 성격: 멱등. 새 표만 만든다. 옛 API·옛 앱은 이 표를 쓰지 않으므로 그대로 동작한다.
-- 적용: begin; set local role bara_edu_service; <이 파일>; commit;
-- 배포 순서: 이 패치 -> API 다시 시작(시작할 때 표 목록을 읽는다) -> 앱.
-- 롤백: drop table if exists home_banners;  (등록한 배너가 지워진다)

create table if not exists home_banners (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 60),
  body text check (char_length(body) <= 120),
  link_label text not null check (char_length(link_label) between 1 and 20),
  link_url text not null check (char_length(link_url) <= 300 and link_url ~ '^/($|[^/\\\s][^\\\s]*$)'),
  image_type text check (image_type in ('image/jpeg', 'image/png', 'image/webp')),
  image_data text check (char_length(image_data) <= 820000),
  is_active boolean not null default false,
  "order" integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint home_banners_image_check check ((image_type is null) = (image_data is null))
);
alter table home_banners enable row level security;
drop policy if exists "home_banners_select" on home_banners;
create policy "home_banners_select" on home_banners for select using (is_active or is_admin());
drop policy if exists "home_banners_admin_insert" on home_banners;
create policy "home_banners_admin_insert" on home_banners for insert with check (is_admin());
drop policy if exists "home_banners_admin_update" on home_banners;
create policy "home_banners_admin_update" on home_banners for update using (is_admin()) with check (is_admin());
drop policy if exists "home_banners_admin_delete" on home_banners;
create policy "home_banners_admin_delete" on home_banners for delete using (is_admin());
grant select, insert, update, delete on home_banners to bara_edu_anon, bara_edu_authenticated;
