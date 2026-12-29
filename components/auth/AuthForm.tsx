'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { signup, login, type AuthFormState } from '@/app/actions/auth';
import { SIGNUP_CONSENT, SIGNUP_NOTICE_VERSION } from '@/data/consent-copy';
import { siteConfig } from '@/data/site-config';
import ResendConfirmationForm from '@/components/auth/ResendConfirmationForm';
import PasswordField from '@/components/auth/PasswordField';
import { ConfirmNote, usePasswordConfirm } from '@/components/auth/usePasswordConfirm';
import {
  LINK_CLASS,
  LINK_INLINE_CLASS,
  NOTICE,
  PAGE_DESC_CLASS,
  PAGE_TITLE_CLASS,
  PRIMARY_BTN,
  SECONDARY_BTN,
} from '@/components/auth/styles';
import { AlertIcon } from '@/components/error/icons';
import ChoiceField from '@/components/ui/ChoiceField';
import ConsentNotice from '@/components/ui/ConsentNotice';
import TextField from '@/components/ui/TextField';
import { LIMITS, MSG_BAD_CREDENTIALS } from '@/lib/form-messages';
import { TRAP_FIELD } from '@/lib/signup-guard';

const initialState: AuthFormState = undefined;

type AuthFormProps = {
  mode: 'signup' | 'signin';
  redirectTo?: string;
};

export default function AuthForm({ mode, redirectTo }: AuthFormProps) {
  const isSignup = mode === 'signup';
  const [state, formAction, pending] = useActionState(isSignup ? signup : login, initialState);
  // 오류 응답 뒤에도 남기려고 제어 입력으로 둔다(React는 액션이 끝나면 나머지 칸을 비운다).
  // 로그인 비밀번호만 비운다 — 틀렸을 때 새로 적게.
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  // 체크 칸은 checked로 두면 액션 뒤 초기화 때 화면에서만 풀린다. defaultChecked로 두면 고른 값으로 초기화된다.
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  // 두 비밀번호 칸의 [보기]는 같은 상태를 공유한다 — 어느 쪽을 눌러도 두 칸이 함께 보이고 숨겨진다(대표 판단).
  const [shown, setShown] = useState(false);
  const { note, warned, compare, pwRef, confirmRef, invalid } = usePasswordConfirm();
  const loginPwRef = useRef<HTMLInputElement>(null);

  const error = state && 'error' in state ? state.error : null;
  const badCredentials = !isSignup && error === MSG_BAD_CREDENTIALS;

  useEffect(() => {
    if (badCredentials) loginPwRef.current?.focus();
  }, [state, badCredentials]);

  if (state && 'pendingConfirmation' in state) {
    return state.source === 'login' ? <LoginPending email={state.email} /> : <SignupSent email={state.email} />;
  }

  return (
    <form
      action={formAction}
      className="flex flex-col gap-[18px]"
      onSubmit={(e) => {
        if (!isSignup) return;
        // 제출 때 평문이 화면에 남지 않게 숨김으로 되돌린다(값은 그대로).
        setShown(false);
        const result = compare({ emptyIsError: true });
        if (result === 'mismatch' || result === 'empty') {
          e.preventDefault();
          confirmRef.current?.focus();
        }
      }}
    >
      <div>
        <h1 className={PAGE_TITLE_CLASS}>{isSignup ? '회원가입' : '로그인'}</h1>
        <p className={PAGE_DESC_CLASS}>
          {isSignup ? '가입하면 강좌를 신청하고 진단 결과를 모아 볼 수 있어요.' : '이메일과 비밀번호를 입력해 주세요.'}
        </p>
      </div>

      {isSignup && (
        <TextField
          id="name"
          name="name"
          label="이름"
          placeholder="이름을 입력하세요"
          autoComplete="name"
          required
          maxLength={LIMITS.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      <TextField
        id="email"
        name="email"
        type="email"
        label="이메일"
        placeholder="example@email.com"
        help={isSignup ? '이 주소로 확인 메일을 보내요.' : undefined}
        autoComplete={isSignup ? 'email' : 'username'}
        autoCapitalize="none"
        spellCheck={false}
        required
        maxLength={LIMITS.email}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {isSignup ? (
        <>
          <PasswordField
            id="password"
            name="password"
            label="비밀번호"
            hint="8자 이상 입력해 주세요."
            shown={shown}
            onToggle={() => setShown((v) => !v)}
            toggleName="비밀번호"
            controls="password passwordConfirm"
            autoComplete="new-password"
            required
            maxLength={LIMITS.password}
            ref={pwRef}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (warned) compare({ emptyIsError: false });
            }}
          />
          <div className="flex flex-col gap-2">
            <PasswordField
              id="passwordConfirm"
              name="passwordConfirm"
              label="비밀번호 확인"
              hint="한 번 더 입력해 주세요. 다음 단계에서 이 비밀번호가 다시 필요해요."
              shown={shown}
              onToggle={() => setShown((v) => !v)}
              toggleName="비밀번호 확인"
              controls="password passwordConfirm"
              autoComplete="new-password"
              required
              maxLength={LIMITS.password}
              invalid={invalid}
              describedBy={invalid ? 'passwordConfirm-note' : undefined}
              ref={confirmRef}
              value={passwordConfirm}
              onChange={(e) => {
                setPasswordConfirm(e.target.value);
                if (warned) compare({ emptyIsError: false });
              }}
              onBlur={() => compare({ emptyIsError: false })}
            />
            <ConfirmNote id="passwordConfirm-note" note={note} />
          </div>
          <TextField
            id="phone"
            name="phone"
            type="tel"
            label="연락처 (선택)"
            placeholder="010-0000-0000"
            autoComplete="tel"
            maxLength={LIMITS.phone}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          {/* 자동 가입 막기용 함정 칸. 화면·화면 읽기 프로그램·Tab 이동에서 모두 빠진다. display:none은 건너뛰는 봇이 있어 화면 밖에 둔다. */}
          <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
            <label>
              비워 두세요
              {/* data-*: 비밀번호 관리자가 이 칸을 채우지 않게 */}
              <input
                type="text"
                name={TRAP_FIELD}
                tabIndex={-1}
                autoComplete="off"
                defaultValue=""
                data-1p-ignore
                data-lpignore="true"
                data-bwignore
                data-form-type="other"
              />
            </label>
          </div>
          <div className="flex flex-col">
            <input type="hidden" name="noticeVersion" value={SIGNUP_NOTICE_VERSION} />
            <ChoiceField type="checkbox" name="ageConfirmed" required defaultChecked={ageConfirmed} onChange={(e) => setAgeConfirmed(e.target.checked)}>
              만 14세 이상이에요 (필수)
            </ChoiceField>
            <ChoiceField type="checkbox" name="agreeTerms" required defaultChecked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)}>
              <Link href="/legal/terms" target="_blank" className={LINK_INLINE_CLASS}>
                이용약관
              </Link>
              에 동의합니다 (필수)
            </ChoiceField>
            <ChoiceField type="checkbox" name="agreePrivacy" aria-describedby="privacy-consent" required defaultChecked={agreePrivacy} onChange={(e) => setAgreePrivacy(e.target.checked)}>
              <Link href="/legal/privacy" target="_blank" className={LINK_INLINE_CLASS}>
                개인정보 수집·이용
              </Link>
              에 동의합니다 (필수)
            </ChoiceField>
            <ConsentNotice id="privacy-consent" items={SIGNUP_CONSENT} />
          </div>
        </>
      ) : (
        <TextField
          id="password"
          name="password"
          type="password"
          label="비밀번호"
          error={badCredentials && !pending ? error : undefined}
          announceError
          autoComplete="current-password"
          required
          ref={loginPwRef}
        />
      )}
      {!isSignup && redirectTo && <input type="hidden" name="redirect" value={redirectTo} />}

      {error && !badCredentials && (
        <p role="alert" className={NOTICE}>
          <AlertIcon className="mt-0.5 size-6 shrink-0 text-negative-strong" />
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} aria-busy={pending} className={PRIMARY_BTN}>
        {isSignup ? (pending ? '가입하는 중이에요' : '가입하기') : pending ? '로그인하는 중이에요' : '로그인'}
      </button>

      {/* 이메일은 URL로 넘기지 않는다(대표 결정 6). */}
      {!isSignup && (
        <Link href="/forgot-password" className={`${LINK_CLASS} -my-2.5 self-start`}>
          비밀번호를 잊으셨나요?
        </Link>
      )}

      <p className="flex flex-wrap items-center gap-x-2.5 border-t border-line pt-2 text-body text-ink-body">
        {isSignup ? '이미 가입했나요?' : '처음 오셨나요?'}
        <Link href={isSignup ? '/sign-in' : '/sign-up'} className={LINK_CLASS}>
          {isSignup ? '로그인' : '회원가입'}
        </Link>
      </p>
    </form>
  );
}

// 폼 대신 나타나는 안내. 화면이 바뀐 것을 알 수 있게 제목으로 초점을 옮긴다.
function PendingTitle({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <h1 ref={ref} tabIndex={-1} className={PAGE_TITLE_CLASS}>
      {children}
    </h1>
  );
}

// 가입한 뒤. 가입 여부를 숨기려고 신규·기존 모두 같은 문구를 쓴다(대표 결정 2026-11-25).
// 같은 주소로 가는 링크는 <a>로 둔다 — Link는 폼 상태가 남아 이 안내가 그대로 보인다.
function SignupSent({ email }: { email: string }) {
  return (
    <div className="flex flex-col gap-3.5">
      <PendingTitle>메일을 확인해 주세요</PendingTitle>
      <p className="text-body text-ink-body break-keep">
        <span className="break-all font-semibold text-ink">{email}</span>로 안내 메일을 보냈어요. 가입이 처음이면 메일 안의 링크를 열고 방금 정한
        비밀번호를 한 번 더 입력해 주세요. 그러면 가입이 끝나요.
      </p>
      <p className="text-small text-ink-muted break-keep">
        몇 분이 지나도 메일이 안 보이면 스팸메일함도 확인해 주세요. 그래도 없으면 전화로 문의해 주세요. {siteConfig.phone}
        {siteConfig.supportHours ? ` (${siteConfig.supportHours})` : ''}
      </p>
      <div className="flex flex-col gap-3 pt-1">
        <ResendConfirmationForm defaultEmail={email} />
        <Link href="/sign-in" className={PRIMARY_BTN}>
          로그인 화면으로
        </Link>
      </div>
      {/* 가입 여부를 암시하는 "이미"·"다시"를 쓰지 않는다(카피 EP-SIGNUP-DONE) */}
      <p className="text-small text-ink-muted break-keep">
        비밀번호가 기억나지 않으면{' '}
        <Link href="/forgot-password" className={LINK_INLINE_CLASS}>
          비밀번호 찾기
        </Link>
        를 눌러 주세요.
      </p>
      <a href="/sign-up" className={`${LINK_CLASS} self-start`}>
        이메일 주소를 잘못 썼다면 처음부터 다시 쓰기
      </a>
    </div>
  );
}

// 인증을 끝내지 않은 계정으로 로그인했을 때. 메일을 새로 보내지 않았으므로 "보냈어요"라고 하지 않는다.
// 비밀번호가 맞은 사람에게만 보이는 화면이라 "가입도 함께 끝나요"라고 말해도 열거가 아니다(카피 EP-PENDING-LOGIN).
function LoginPending({ email }: { email: string }) {
  return (
    <div className="flex flex-col gap-3.5">
      <PendingTitle>이메일 인증이 아직 끝나지 않았어요</PendingTitle>
      <p className="text-body text-ink-body break-keep">
        받은 인증 메일의 링크를 눌러 주세요. 링크를 열면 가입할 때 정한 비밀번호를 한 번 더 입력해요. 메일이 없으면 아래에서 다시 받을 수 있어요.
      </p>
      <p className="text-body text-ink-body break-keep">
        가입할 때 정한 비밀번호가 기억나지 않나요? 비밀번호를 새로 정하면 가입도 함께 끝나요.
      </p>
      <div className="flex flex-col gap-3 pt-1">
        <Link href="/forgot-password" className={SECONDARY_BTN}>
          비밀번호 새로 정하기
        </Link>
        <ResendConfirmationForm defaultEmail={email} />
        <a href="/sign-in" className={PRIMARY_BTN}>
          로그인 화면으로
        </a>
      </div>
    </div>
  );
}
