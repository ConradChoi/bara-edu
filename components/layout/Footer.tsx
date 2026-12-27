import FooterBody from './FooterBody';
import { hasRefundPolicy } from '@/lib/refund-policy';

// 전자상거래법 제10조 표시사항 + 약관/처리방침 링크. 이전에는 "주식회사 일리아 · ylia.io"
// 한 줄뿐이었고 ComingSoon 화면에만 쓰여, 실제 서비스 화면(/courses, /my, /sign-in 등)
// 어디에도 법정 표시사항이 노출된 적이 없었다(홈 화면 작업 중 발견, 2026-08-10).
export default async function Footer() {
  return <FooterBody hasRefundPolicy={await hasRefundPolicy()} />;
}
