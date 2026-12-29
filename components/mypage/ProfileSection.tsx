import { changePassword, deleteContactInfo, updateContactInfo, withdraw } from '@/app/actions/account';
import PhotoField from '@/components/enrollment/PhotoField';
import PasswordChangeForm from '@/components/mypage/PasswordChangeForm';
import { CARD } from '@/components/mypage/styles';
import WithdrawForm from '@/components/mypage/WithdrawForm';
import { buttonClass, FOCUS } from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import ChoiceField from '@/components/ui/ChoiceField';
import ConsentNotice from '@/components/ui/ConsentNotice';
import SubmitButton from '@/components/ui/SubmitButton';
import TextField from '@/components/ui/TextField';
import { CONTACT_CONSENT } from '@/data/consent-copy';
import { WITHDRAW_NOTE } from '@/data/diagnosis/consent-copy';
import { phoneHref, siteConfig } from '@/data/site-config';

export default function ProfileSection({
  name,
  email,
  phone,
  address,
  hasPhoto,
  photoError,
}: {
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  hasPhoto: boolean;
  photoError?: string;
}) {
  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <section className={CARD}>
        <h2 className="text-title-3 text-ink">내 정보</h2>
        <dl className="mt-3 divide-y divide-line">
          {[
            ['이름', name],
            ['이메일', email],
            ['휴대전화', phone ?? '등록하지 않았어요'],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:gap-4">
              <dt className="shrink-0 text-body text-ink-muted sm:w-24">{label}</dt>
              <dd className="min-w-0 break-words text-body-strong text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 break-keep text-small text-ink-body">
          이름과 휴대전화를 바꾸려면 고객센터로 전화해 주세요. 가입한 이메일 주소를 말씀해 주시면 바로 도와 드려요. 전화{' '}
          <a href={phoneHref} className={`rounded-tag text-brand-700 underline underline-offset-4 ${FOCUS}`}>
            {siteConfig.phone}
          </a>{' '}
          / 운영시간 {siteConfig.supportHours}
        </p>
      </section>

      <section className={CARD}>
        <h2 className="text-title-4 text-ink">자격증 발급 정보</h2>
        <p className="mt-1 break-keep text-body text-ink-body">
          수강 신청할 때 적은 주소와 자격증용 사진이에요. 바꾸면 다음 신청부터 쓰여요.
        </p>
        <form action={updateContactInfo} className="mt-4 flex max-w-[560px] flex-col gap-5">
          <TextField id="address" name="address" label="주소" defaultValue={address ?? ''} autoComplete="street-address" />
          <PhotoField hasPhoto={hasPhoto} optional serverError={photoError} />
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
        {(address || hasPhoto) && (
          <div className="mt-6 flex flex-col items-start gap-3 border-t border-line pt-5">
            <p className="break-keep text-body text-ink-body">더 필요하지 않으면 저장된 주소와 사진을 지울 수 있어요.</p>
            <ConfirmDialog
              triggerLabel="주소와 사진 지우기"
              triggerClassName={`cursor-pointer ${buttonClass({ variant: 'secondary', size: 'md' })}`}
              title="저장된 주소와 사진을 지울까요?"
              description="되돌릴 수 없어요. 아직 받지 않은 수료증·자격증이 있으면 발급에 필요할 수 있어요. 그때는 다시 등록해 주세요."
              confirmLabel="지우기"
              pendingLabel="지우는 중이에요"
              tone="danger"
              look="renewal"
              describe
              initialFocus="cancel"
              action={deleteContactInfo}
            />
          </div>
        )}
      </section>

      <section className={CARD}>
        <h2 className="text-title-4 text-ink">비밀번호 변경</h2>
        <PasswordChangeForm action={changePassword} />
      </section>

      <section className={`${CARD} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-title-4 text-ink">회원 탈퇴</h2>
          <p className="break-keep text-body text-ink-body">{WITHDRAW_NOTE}</p>
        </div>
        <div className="shrink-0">
          <WithdrawForm action={withdraw} />
        </div>
      </section>
    </div>
  );
}
