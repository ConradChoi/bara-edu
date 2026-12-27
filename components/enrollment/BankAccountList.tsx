import CopyButton from '@/components/ui/CopyButton';
import { getBankAccounts } from '@/lib/supabase/queries';

// 입금 계좌 안내 — Admin에서 등록한 계좌(최대 3개)를 그대로 보여준다. 신청 확인 화면과
// 입금 대기 안내(PaymentGuide) 양쪽에서 재사용한다.
export default async function BankAccountList() {
  const accounts = await getBankAccounts();

  if (accounts.length === 0) {
    return <p className="text-body text-ink-body">계좌 정보를 준비 중이에요. 전화로 문의해 주세요.</p>;
  }

  return (
    <div className="flex w-full flex-col gap-2">
      {accounts.map((account) => (
        <div key={account.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-control bg-surface-subtle px-4 py-3">
          <p className="min-w-0 text-small text-ink-body">
            {account.bankName} · {account.accountHolder}
            <strong className="block whitespace-nowrap text-body-strong text-ink">{account.accountNumber}</strong>
          </p>
          <CopyButton value={account.accountNumber} size="lg" target={`${account.bankName} 계좌번호`} />
        </div>
      ))}
      <p className="text-small text-ink-muted">위 계좌 중 하나를 골라 본인 이름으로 입금해 주세요.</p>
    </div>
  );
}
