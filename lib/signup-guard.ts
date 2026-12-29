// 자동 가입(봇) 막기. 걸리면 API를 부르지 않으므로 인증 메일도 나가지 않는다.
// 사람이 걸릴 수도 있어 조용히 성공한 척하지 않고, 고칠 수 있게 이유를 알려 준다.
// 설계: docs/02-design/features/bara-edu-lms.signup-bot-guard.md

// 화면에 보이지 않는 함정 칸의 이름. 사람은 볼 수 없으니 값이 있으면 자동 입력이다.
export const TRAP_FIELD = 'homepage';

// 국내 번호(0으로 시작하는 9~12자리, +82·82로 시작하는 번호)와 + 또는 00으로 시작하는 해외 번호만 받는다.
// 전각 숫자, 긴 하이픈, 연락처 앱에서 복사할 때 붙는 보이지 않는 글자는 맞춰 놓고 본다.
export function isContactPhone(raw: string): boolean {
  const text = raw.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\p{Pd}/gu, '-').trim();
  if (!/^\(?\+?[\d\s()./-]+$/.test(text)) return false;
  const digits = text.replace(/\D/g, '');
  if (/^(00)?820?1\d{8,9}$/.test(digits)) return true;
  if (/^\(?\+/.test(text)) return /^[1-9]\d{7,14}$/.test(digits);
  if (digits.startsWith('00')) return /^00[1-9]\d{7,14}$/.test(digits);
  return /^0[1-9]\d{7,10}$/.test(digits);
}

// 띄어쓰기 없는 긴 영문에서 소문자 뒤에 대문자가 세 번 이상 나오는 이름(예: qWeRtYuIoPaSdF). 한글 이름은 걸리지 않는다.
export function looksRandomName(name: string): boolean {
  return /^[A-Za-z]{12,}$/.test(name) && (name.match(/[a-z](?=[A-Z])/g)?.length ?? 0) >= 3;
}
