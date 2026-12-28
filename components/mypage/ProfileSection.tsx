import { changePassword, updateContactInfo, withdraw } from '@/app/actions/account';
import PhotoField from '@/components/enrollment/PhotoField';
import PasswordChangeForm from '@/components/mypage/PasswordChangeForm';
import { CARD } from '@/components/mypage/styles';
import WithdrawForm from '@/components/mypage/WithdrawForm';
import { FOCUS } from '@/components/ui/Button';
import SubmitButton from '@/components/ui/SubmitButton';
import TextField from '@/components/ui/TextField';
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
          <SubmitButton pendingLabel="저장하는 중이에요">저장하기</SubmitButton>
        </form>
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
