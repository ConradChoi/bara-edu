import type { Metadata } from 'next';
import AuthForm from '@/components/auth/AuthForm';
import { MFA_COPY } from '@/lib/mfa-copy';

export const metadata: Metadata = { title: '로그인 | 바라 평생교육원' };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string; reset?: string; ended?: string }>;
}) {
  const { redirect, reset, ended: endedParam } = await searchParams;
  // 관리자 세션 자동 로그아웃 이유(기획서 4.9, 카피 6장). max·idle 외 값은 무시하고 기본 안내를 쓴다.
  const ended = endedParam === 'max' || endedParam === 'idle' ? endedParam : null;
  const fromAdmin = typeof redirect === 'string' && (redirect === '/admin' || redirect.startsWith('/admin/'));

  return (
    <div className="flex flex-col gap-5">
      {ended && (
        <div role="status" className="rounded-control bg-caution-soft px-4 py-3 text-body text-ink break-keep">
          <p className="font-semibold">{ended === 'max' ? MFA_COPY['MFA-SESSION-MAX'] : MFA_COPY['MFA-SESSION-IDLE']}</p>
          {fromAdmin && <p className="mt-1">{MFA_COPY['MFA-SESSION-WHY']}</p>}
          <p className="mt-1">{MFA_COPY['MFA-SESSION-NOTE']}</p>
        </div>
      )}
      {/* 처음 온 방문자와 세션이 끝난 회원이 모두 보는 안내라 "만료"라고 하지 않는다. */}
      {redirect && !ended && (
        <div className="rounded-control bg-brand-50 px-4 py-3 text-body text-ink break-keep">
          <p className="font-semibold">로그인이 필요해요</p>
          <p>로그인하면 보던 화면으로 돌아가요.</p>
        </div>
      )}
      {reset && (
        // 재설정이 모든 세션을 지우므로 다른 기기 안내를 덧붙인다(RP-SUCCESS).
        <div role="status" className="rounded-control bg-positive-soft px-4 py-3 text-body text-ink break-keep">
          <p className="font-semibold">비밀번호가 변경됐어요.</p>
          <p>새 비밀번호로 로그인해 주세요. 다른 기기에서는 다시 로그인해야 해요.</p>
        </div>
      )}
      <AuthForm mode="signin" redirectTo={redirect} />
    </div>
  );
}
