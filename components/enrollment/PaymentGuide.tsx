import BankAccountList from '@/components/enrollment/BankAccountList';
import { formatKstDateTime } from '@/lib/kst';

// 기한은 신청 시각부터 3일이라 시각까지 보여 준다(그 시각이 지나면 API가 만료 처리).
// 무통장입금 안내 (F-PUB-6). 계좌는 관리자(계좌정보 관리)가 등록한 값이다. 신청 카드 안에 들어간다.
export default function PaymentGuide({ paymentDueAt }: { paymentDueAt: string }) {
  return (
    <div className="flex w-full flex-col gap-4">
      <p className="break-keep text-body-strong text-ink">{formatKstDateTime(paymentDueAt)}까지 입금해 주세요.</p>
      <BankAccountList />
    </div>
  );
}
