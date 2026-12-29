'use client';

import { createContext, useActionState, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ApplyState } from '@/app/actions/enrollment';
import PhotoField from '@/components/enrollment/PhotoField';
import TextField from '@/components/ui/TextField';
import { siteConfig } from '@/data/site-config';
import { PHOTO_MESSAGES } from '@/lib/photo-rules';

export const APPLY_ERROR = {
  'agree-required': '약관 두 가지에 모두 동의해야 신청할 수 있어요',
  'notice-changed': '동의 안내가 바뀌었어요. 아래 내용을 다시 확인하고 신청해 주세요.',
  conflict: '처리 중 문제가 발생했어요. 신청 현황을 확인한 뒤 다시 시도해 주세요.',
  'address-required': '주소를 입력해 주세요',
  'photo-required': '자격증용 사진을 골라 주세요',
  'photo-invalid': PHOTO_MESSAGES['photo-invalid'],
  'photo-failed': `사진을 저장하는 곳에 문제가 생겨 올리지 못했어요. 잠시 후 다시 시도해 주세요. 계속되면 전화로 문의해 주세요. ${siteConfig.phone}`,
  'photo-too-large': PHOTO_MESSAGES['photo-too-large'],
} as const;

export const ApplyStateContext = createContext<ApplyState>(null);

// 오류를 화면 이동 없이 이 폼에 돌려받는다. redirect로 돌아오면 폼이 새로 만들어져 적은 주소가 지워진다.
export default function ApplyForm({ action, children }: { action: (prev: ApplyState, formData: FormData) => Promise<ApplyState>; children: ReactNode }) {
  const [state, formAction] = useActionState(action, null);
  const alert = useRef<HTMLParagraphElement>(null);
  // 신청 버튼은 화면 아래에 있어 위쪽 알림이 보이지 않는다. 오류가 날 때마다 알림으로 옮긴다.
  useEffect(() => {
    if (state) alert.current?.focus();
  }, [state]);
  return (
    <ApplyStateContext value={state}>
      <form action={formAction} className="bg-surface-subtle">
        <div className="mx-auto max-w-[1248px] px-5 pt-6 lg:px-6 lg:pt-10">
          <h1 className="text-title-m1 text-ink lg:text-title-1">수강 신청</h1>
          {state && (
            <p ref={alert} role="alert" tabIndex={-1} className="mt-5 scroll-mt-24 rounded-control bg-negative-soft px-4 py-3 text-body text-ink break-keep outline-none lg:mt-7">
              {APPLY_ERROR[state.error]}
            </p>
          )}
        </div>
        {children}
      </form>
    </ApplyStateContext>
  );
}

// 제출이 끝나면 React가 폼을 처음 값으로 되돌리므로 적은 주소를 들고 있는다.
export function ApplyAddressField({ initial }: { initial: string }) {
  const state = useContext(ApplyStateContext);
  const [address, setAddress] = useState(initial);
  return (
    <TextField
      id="address"
      name="address"
      label="주소"
      placeholder="예: 경기도 광명시 오리로 362"
      autoComplete="street-address"
      required
      value={address}
      onChange={(e) => setAddress(e.target.value)}
      error={state?.error === 'address-required' ? APPLY_ERROR[state.error] : undefined}
    />
  );
}

export function ApplyPhotoField({ hasPhoto }: { hasPhoto: boolean }) {
  const state = useContext(ApplyStateContext);
  return <PhotoField hasPhoto={hasPhoto} serverError={state?.error.startsWith('photo-') ? APPLY_ERROR[state.error] : undefined} />;
}
