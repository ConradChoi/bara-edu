'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import type { ContactState } from '@/app/actions/account';
import PhotoField from '@/components/enrollment/PhotoField';
import ChoiceField from '@/components/ui/ChoiceField';
import ConsentNotice from '@/components/ui/ConsentNotice';
import SubmitButton from '@/components/ui/SubmitButton';
import TextField from '@/components/ui/TextField';
import { CONTACT_CONSENT } from '@/data/consent-copy';
import { PHOTO_MESSAGES } from '@/lib/photo-rules';

export const CONTACT_ERROR = {
  'photo-too-large': PHOTO_MESSAGES['photo-too-large'],
  'photo-invalid': PHOTO_MESSAGES['photo-invalid'],
  'photo-failed': '사진을 저장하는 곳에 문제가 생겨 올리지 못했어요. 잠시 후 다시 시도해 주세요.',
  'contact-consent': '주소와 사진을 저장하려면 개인정보 수집·이용에 동의해 주세요.',
  failed: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
} as const;

// 오류를 화면 이동 없이 이 폼에 돌려받는다(수강 신청의 ApplyForm과 같다). redirect로 돌아오면 폼이 새로 만들어져 적은 주소가 지워진다.
export default function ContactForm({
  action,
  address,
  hasPhoto,
}: {
  action: (prev: ContactState, formData: FormData) => Promise<ContactState>;
  address: string | null;
  hasPhoto: boolean;
}) {
  const [state, formAction] = useActionState(action, null);
  const [value, setValue] = useState(address ?? '');
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!state) return;
    alert.current?.focus();
    // 지난 결과 안내(「저장했어요」 등)가 이번 오류와 함께 보이지 않게 한다. SettingsNotice가 이 값을 본다.
    if (/[?&]settings(Success|Error)=/.test(window.location.search)) window.history.replaceState(null, '', '/my?tab=profile');
  }, [state]);
  return (
    <form action={formAction} className="mt-4 flex max-w-[560px] flex-col gap-5">
      {state && (
        <p ref={alert} role="alert" tabIndex={-1} className="scroll-mt-24 rounded-control bg-negative-soft px-4 py-3 text-body text-ink break-keep outline-none">
          {CONTACT_ERROR[state.error]}
          {state.repickPhoto && ' 사진은 다시 골라 주세요.'}
        </p>
      )}
      <TextField id="address" name="address" label="주소" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="street-address" />
      <PhotoField hasPhoto={hasPhoto} optional serverError={state?.error.startsWith('photo-') ? CONTACT_ERROR[state.error] : undefined} />
      {!address && !hasPhoto && (
        <div className="flex flex-col">
          <ChoiceField type="checkbox" name="agreeContact" aria-describedby="contact-consent" required>
            개인정보 수집·이용에 동의해요 (필수)
          </ChoiceField>
          <ConsentNotice id="contact-consent" items={CONTACT_CONSENT} />
        </div>
      )}
      <SubmitButton pendingLabel="저장하는 중이에요">저장하기</SubmitButton>
    </form>
  );
}
