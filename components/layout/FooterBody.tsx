import Link from 'next/link';
import { FOCUS } from '@/components/ui/Button';
import { siteConfig } from '@/data/site-config';

const LINK = `inline-flex min-h-11 items-center rounded-tag text-ink hover:text-brand-700 hover:underline ${FOCUS}`;
const CONTACT = `inline-flex min-h-11 items-center rounded-tag underline underline-offset-2 hover:text-brand-700 ${FOCUS}`;
const INLINE = `rounded-tag underline underline-offset-2 hover:text-brand-700 ${FOCUS}`;

// 전자상거래법 제10조 표시사항 + 약관/처리방침 링크. 데이터 조회가 없는 순수 컴포넌트다.
// 환불정책 링크는 CMS 조회가 필요해 Footer가 hasRefundPolicy로 넘긴다. 오류 화면(404, app/error.tsx, 503)은
// API 장애 중에 또 API를 부르면 안 되므로 이 컴포넌트만 쓰고 환불정책 링크는 생략한다.
export default function FooterBody({ hasRefundPolicy = false }: { hasRefundPolicy?: boolean }) {
  const digitsOnlyPhone = siteConfig.phone.replace(/[^0-9]/g, '');

  return (
    <footer className="w-full bg-surface-footer">
      <div className="mx-auto flex max-w-[1248px] flex-col gap-1.5 px-5 pb-11 pt-7 text-small text-ink-body lg:px-6">
        <div className="flex flex-wrap gap-x-[18px]">
          <Link href="/legal/terms" className={LINK}>
            이용약관
          </Link>
          <Link href="/legal/privacy" className={`${LINK} font-bold`}>
            개인정보처리방침
          </Link>
          {hasRefundPolicy && (
            <Link href="/legal/refund-policy" className={LINK}>
              환불정책
            </Link>
          )}
        </div>
        <p>
          {siteConfig.name} · 운영 {siteConfig.operator} · 대표 {siteConfig.representative}
        </p>
        <p>
          사업자등록번호 {siteConfig.businessRegistrationNumber} · 통신판매업 신고번호 {siteConfig.mailOrderLicenseNumber} ·{' '}
          <a href={siteConfig.ftcBizInfoUrl} target="_blank" rel="noopener noreferrer" className={INLINE}>
            사업자정보 확인
          </a>
        </p>
        <p>주소 {siteConfig.address}</p>
        <p>
          대표전화{' '}
          <a href={`tel:${digitsOnlyPhone}`} className={CONTACT}>
            {siteConfig.phone}
          </a>{' '}
          · 이메일{' '}
          <a href={`mailto:${siteConfig.email}`} className={CONTACT}>
            {siteConfig.email}
          </a>
        </p>
        <p>호스팅서비스 제공 {siteConfig.hostingProvider}</p>
      </div>
    </footer>
  );
}
