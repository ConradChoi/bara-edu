'use client';

import { useState, useSyncExternalStore } from 'react';
import { buttonClass, ButtonLink } from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';
import { clearPendingClaim, readPendingClaim } from '@/components/diagnosis/selfcheck-draft';

const subscribe = () => () => {};

// 자가진단 결과에서 [회원가입]으로 넘어온 사람에게, 가입이 끝난 뒤 보던 결과로 돌아가는 길을 알린다. 가입은 메일 확인을
// 거치느라 ?redirect=를 왕복시키지 못해 PendingClaimLink가 남긴 localStorage 힌트를 쓴다(flows.md Q10).
// 지금 가입한 사람이 진단한 사람과 다를 수 있어(함께 쓰는 기기) 결과로 바로 보내지 않고 먼저 묻는다.
export default function PendingClaimNotice() {
  const token = useSyncExternalStore(subscribe, readPendingClaim, () => null);
  const [closed, setClosed] = useState(false);
  if (!token || closed) return null;
  return (
    <Notice tone="caution">
      <p className="text-body-strong">가입하기 전에 자가진단을 하셨나요?</p>
      <p className="mt-1">이 기기에서 한 진단 결과가 있어요. 본인이 한 진단이면 결과를 열어 내 계정에 연결할 수 있어요.</p>
      <div className="mt-3 flex flex-col gap-2.5 pb-1 sm:flex-row">
        <ButtonLink href={`/selfcheck/result/${encodeURIComponent(token)}`} size="md">
          내 진단 결과 보기
        </ButtonLink>
        <button
          type="button"
          className={`cursor-pointer ${buttonClass({ variant: 'secondary', size: 'md' })}`}
          onClick={() => {
            clearPendingClaim();
            setClosed(true);
          }}
        >
          제가 한 진단이 아니에요
        </button>
      </div>
    </Notice>
  );
}
