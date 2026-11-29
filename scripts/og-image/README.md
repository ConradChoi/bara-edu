# og:image 원본

`app/opengraph-image.png`(1200×630)를 만드는 HTML 원본입니다. 스펙: `docs/02-design/features/bara-edu-lms.og-image.md`.

다시 만들 때: `og-image.html`을 Chrome에서 뷰포트 1200×630, 배율 1로 열고 글꼴 로딩(`document.fonts.ready`)을 기다린 뒤 `#og` 요소를 캡처해 `app/opengraph-image.png`에 덮어씁니다(2026-11-29에는 playwright-core로 캡처, 30KB).
문구를 바꾸면 `app/opengraph-image.alt.txt`와 `test/lib/organization-jsonld.test.ts`의 alt 기대값도 함께 바꿉니다.
카카오톡은 미리보기를 캐시하므로 배포 뒤 카카오 공유 디버거에서 캐시를 초기화합니다.
