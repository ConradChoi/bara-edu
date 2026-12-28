import CopyButton from '@/components/ui/CopyButton';
import { getBankAccounts } from '@/lib/supabase/queries';

// 입금 계좌 안내 — Admin에서 등록한 계좌(최대 3개)를 그대로 보여준다. 신청 완료 화면과
// 강좌 상세의 입금 대기 안내(PaymentGuide) 양쪽에서 재사용한다.
export default async function BankAccountList() {
  const accounts = await getBankAccounts();

  if (accounts.length === 0) {
    return <p className="text-body text-ink-body">계좌 정보를 준비 중이에요. 전화로 문의해 주세요.</p>;
  }

  return (
    <div className="flex w-full flex-col gap-2">
      {accounts.map((account) => (
        <div key={account.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-control bg-brand-50 p-4">
          <p className="min-w-0 text-small text-ink-body">
            {account.bankName} · {account.accountHolder}
            <strong className="block whitespace-nowrap text-body-strong text-ink">{account.accountNumber}</strong>
          </p>
          <CopyButton value={account.accountNumber} size="lg" target={account.bankName} label="계좌번호 복사하기" copiedLabel="복사했어요" failedLabel="복사하지 못했어요" />
        </div>
      ))}
      <p className="break-keep text-small text-ink-muted">
        {accounts.length > 1 ? '위 계좌 중 하나를 골라 본인 이름으로 입금해 주세요.' : '위 계좌에 본인 이름으로 입금해 주세요.'}
      </p>
    </div>
  );
}
