// 이용 안내(/guide)와 홈이 함께 쓰는 문구. 약관·환불정책(CMS)과 어긋나지 않게 고친다.
// 환불 금액·처리 기간은 문서끼리 맞추기 전까지 적지 않는다(renewal-3-home-guide.md).

export type Step = { title: string; description: string };
export type Faq = { question: string; answer: string };

export const HOME_STEPS: Step[] = [
  { title: '강좌 신청', description: '원하는 강좌를 고르고 신청해요.' },
  { title: '수강료 입금', description: '안내받은 계좌로 3일 안에 입금해요.' },
  { title: '강의 듣기', description: '입금이 확인되면 내 강의실에서 배워요.' },
  { title: '수료증 받기', description: '과정을 마치면 강의실에서 발급받아요.' },
];

export const APPLY_STEPS: Step[] = [
  { title: '회원가입', description: '이메일과 이름을 적고 가입해요.' },
  { title: '강좌 신청', description: '원하는 강좌를 고르고 신청해요.' },
  { title: '수강료 입금', description: '안내받은 계좌로 3일 안에 입금해요.' },
  { title: '강의 듣기', description: '입금이 확인되면 내 강의실이 열려요.' },
];

const START: Faq = {
  question: '신청하고 언제부터 들을 수 있나요?',
  answer: '입금을 확인하면 운영자가 승인해요. 승인이 끝나면 바로 강의실을 이용할 수 있어요.',
};
const PAYMENT: Faq = {
  question: '수강료는 어떻게 내나요?',
  answer:
    '지금은 무통장입금으로 받아요. 신청한 뒤 안내하는 계좌로 3일 안에, 신청한 분의 이름으로 입금해 주세요.',
};
const EXPIRED: Faq = {
  question: '3일 안에 입금하지 못하면 어떻게 되나요?',
  answer: '신청이 자동으로 취소돼요. 모집 중이고 자리가 남아 있으면 강좌 화면에서 다시 신청할 수 있어요.',
};
const REFUND: Faq = {
  question: '중간에 그만두면 환불받을 수 있나요?',
  answer: '언제 그만두는지에 따라 환불 금액이 달라지고, 환불되지 않을 수도 있어요. 자세한 기준은 환불정책에 있고, 신청은 고객센터에서 받아요.',
};
const CERTIFICATE: Faq = {
  question: '수료증은 어디에서 받나요?',
  answer: '수료 조건을 모두 채우면 강의실에서 발급받을 수 있어요. 발급 내역은 마이페이지에 남아요.',
};

export const FAQ: Faq[] = [
  START,
  PAYMENT,
  EXPIRED,
  REFUND,
  CERTIFICATE,
  {
    question: '이름이나 휴대전화를 바꾸고 싶어요.',
    answer: '고객센터로 전화해 주세요. 가입한 이메일 주소를 말씀해 주시면 도와 드려요.',
  },
  {
    question: '오프라인 수업은 어디에서 하나요?',
    answer: '강의실의 해당 강의에서 장소를 볼 수 있어요. 아직 장소가 없으면 별도 공지로 안내해 드려요.',
  },
];

export const HOME_FAQ: Faq[] = [START, PAYMENT, REFUND, CERTIFICATE];

export const REFUND_STEPS = [
  '고객센터로 환불을 신청해요.',
  '운영자가 수강 기록을 확인하고 환불 여부와 금액을 알려 드려요.',
  '환불 금액이 있으면 신청한 분 이름의 계좌로 보내 드려요.',
];
