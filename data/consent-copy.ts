// 가입·수강 신청의 개인정보 수집·이용 동의 안내(항목·목적·보유 기간·거부할 권리).
// 출처: 게시 중인 개인정보처리방침 v1.0 제1조 1·2·3항, 제2조, 제3조 1항. 처리방침이 바뀌면 함께 고친다.
export type ConsentItem = readonly [label: string, text: string];

// 동의 기록에 남기는 안내 문구 버전. 아래 문구나 동의 칸의 글을 바꾸면 버전도 올린다.
// 아래 문구와 버전의 짝은 test/lib/consent-copy.test.ts가 검사하지만, 화면에 있는 동의 칸의 글은 직접 챙겨야 한다.
// 형식은 영문 소문자·숫자·붙임표만(API가 검사한다).
export const SIGNUP_NOTICE_VERSION = 'signup-v1';
export const applyNoticeVersion = (withCertificateInfo: boolean) => (withCertificateInfo ? 'apply-certificate-v1' : 'apply-basic-v1');
export const MSG_NOTICE_CHANGED = '동의 안내가 바뀌었어요. 화면을 새로 고친 뒤 내용을 다시 확인해 주세요.';

export const SIGNUP_CONSENT: readonly ConsentItem[] = [
  ['받는 정보', '이름, 이메일, 비밀번호 (필수) / 휴대전화번호 (선택)'],
  ['쓰는 곳', '본인 확인과 로그인, 수강 신청·입금·환불 처리, 학습 관리와 수료증 발급, 이용에 필요한 안내'],
  ['보관 기간', '회원 탈퇴 때까지. 이메일 인증을 끝내지 않으면 가입한 날부터 7일이 지나면 지워요.'],
  ['거부할 권리', '동의하지 않을 수 있어요. 다만 필수 정보에 동의하지 않으면 가입할 수 없어요. 휴대전화번호는 적지 않아도 가입할 수 있어요.'],
];

// 강사과정 안내 신청(자가진단 결과 화면). 출처: 처리방침 v1.0 제1조 3-1항, 제2조, 제3조 1항·2항.
export const LEAD_CONSENT: readonly ConsentItem[] = [
  ['받는 정보', '이름, 연락처(휴대전화 또는 이메일) (필수) / 한 줄 메모 (선택)'],
  ['쓰는 곳', '강사과정 안내와 상담 연락'],
  ['보관 기간', '신청한 날부터 1년. 회원 계정에 연결된 신청은 탈퇴하면 바로 지워요.'],
  ['거부할 권리', '동의하지 않을 수 있어요. 다만 동의하지 않으면 안내를 신청할 수 없어요. 진단 결과는 그대로 볼 수 있어요.'],
];

// 내 정보에서 주소·사진을 처음 저장할 때(신청 화면을 거치지 않으므로 여기서 동의를 받는다).
export const CONTACT_CONSENT: readonly ConsentItem[] = [
  ['받는 정보', '주소, 사진 1장'],
  ['쓰는 곳', '수료증·자격증 발급'],
  ['보관 기간', '회원 탈퇴 때까지. 그 전에도 이 화면에서 지울 수 있어요.'],
  ['거부할 권리', '동의하지 않을 수 있어요. 다만 동의하지 않으면 주소와 사진을 저장할 수 없어요.'],
];

const REFUSE_APPLY: ConsentItem = ['거부할 권리', '동의하지 않을 수 있어요. 다만 동의하지 않으면 이 강좌를 신청할 수 없어요.'];

// 주소·사진을 받는 강좌와 받지 않는 강좌는 받는 정보가 다르다.
export function applyConsent(withCertificateInfo: boolean): readonly ConsentItem[] {
  return withCertificateInfo
    ? [
        ['받는 정보', '주소, 사진 1장, 수강 신청 정보(강좌, 신청 일시와 상태, 결제 방법, 입금 기한)'],
        ['쓰는 곳', '수료증·자격증 발급, 신청 접수와 입금 확인·승인'],
        ['보관 기간', '주소와 사진은 회원 탈퇴 때까지, 신청·입금 기록은 법에 따라 5년'],
        REFUSE_APPLY,
      ]
    : [
        ['받는 정보', '수강 신청 정보(강좌, 신청 일시와 상태, 결제 방법, 입금 기한)'],
        ['쓰는 곳', '신청 접수와 입금 확인·승인'],
        ['보관 기간', '신청·입금 기록은 법에 따라 5년'],
        REFUSE_APPLY,
      ];
}
