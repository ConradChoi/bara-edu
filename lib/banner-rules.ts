// 홈 배너 규칙. 관리자 화면(브라우저)과 서버 액션이 같이 쓴다. DB 제약은 이보다 조금 넉넉하다.
export const BANNER_MAX = 5;
export const BANNER_LIMITS = { title: 40, body: 80, linkLabel: 12 } as const;
export const BANNER_IMAGE_MAX_BYTES = 600 * 1024;
export const BANNER_IMAGE_MAX_WIDTH = 1600;

export const BANNER_ERRORS = {
  validation: '제목, 버튼 글자, 연결할 화면을 확인해 주세요. 글자 수를 넘었을 수도 있어요.',
  'image-too-large': '사진이 너무 커요. 사진을 다시 고르고, 준비했다는 안내가 나온 뒤에 저장해 주세요.',
  'image-invalid': '사진은 JPG, PNG, WebP만 쓸 수 있어요.',
  'max-reached': `배너는 최대 ${BANNER_MAX}개까지 만들 수 있어요.`,
  'already-processed': '다른 곳에서 이미 바뀌었어요. 화면을 새로 고친 뒤 다시 해 주세요.',
  failed: '처리하지 못했어요. 잠시 뒤 다시 해 주세요.',
} as const;
export type BannerError = keyof typeof BANNER_ERRORS;
