// 자격증용 사진 규칙. 화면은 올리기 전에 먼저 알려 주고, 최종 확인은 서버(lib/db/storage.ts)가 파일 내용으로 한다.
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PHOTO_MESSAGES = {
  'photo-invalid': '사진은 JPG, PNG, WebP 파일만 올릴 수 있어요. GIF는 올릴 수 없어요.',
  'photo-too-large': '사진 파일은 5MB까지만 올릴 수 있어요. 더 작은 사진을 골라 주세요.',
} as const;
