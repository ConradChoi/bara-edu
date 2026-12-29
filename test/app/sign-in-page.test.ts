import { beforeEach, expect, test, vi } from 'vitest';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { AuthFormState } from '@/app/actions/auth';

// ---- 로그인·가입 화면의 비밀번호 찾기 진입점과 재설정 성공 배너 (정의서 9.3, 디자인 스펙 P-3, 카피 EP-*·RP-SUCCESS) ----
vi.mock('@/lib/db/auth', () => ({}));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => ({ get: () => null }) }));
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new Error(`REDIRECT:${to}`); } }));

let actionState: AuthFormState = undefined;
vi.mock('react', async (orig) => {
  const actual = await orig<typeof import('react')>();
  return { ...actual, default: actual, useActionState: (_a: unknown, init: unknown) => [actionState ?? init, vi.fn(), false] };
});

import { MSG_BAD_CREDENTIALS, MSG_RATE_LIMITED } from '@/lib/form-messages';
import SignInPage from '@/app/(auth)/sign-in/page';
import SignUpPage from '@/app/(auth)/sign-up/page';

const signIn = async (params: { redirect?: string; reset?: string; ended?: string } = {}) =>
  renderToStaticMarkup((await SignInPage({ searchParams: Promise.resolve(params) })) as ReactElement);
const signUp = async () => renderToStaticMarkup(SignUpPage());

beforeEach(() => {
  actionState = undefined;
});

test('가입: 만 14세 확인은 필수이고 처음에는 비어 있으며, 안내 버전을 함께 보낸다', async () => {
  const h = await signUp();
  const age = h.match(/<input[^>]*name="ageConfirmed"[^>]*>/)![0];
  expect(age).toContain('required');
  expect(age).not.toContain('checked');
  expect(h).toContain('만 14세 이상이에요 (필수)');
  expect(h).toMatch(/<input type="hidden" name="noticeVersion" value="signup-v1"\/>/);
});

test('로그인: [비밀번호를 잊으셨나요?] → /forgot-password(이메일을 URL에 싣지 않는다), 로그인 버튼 바로 아래(renewal-4)', async () => {
  const h = await signIn();
  expect(h).toMatch(/<a class="[^"]*min-h-11[^"]*" href="\/forgot-password">비밀번호를 잊으셨나요\?<\/a>/);
  const pw = h.indexOf('name="password"');
  const link = h.indexOf('href="/forgot-password"');
  expect(pw).toBeGreaterThan(0);
  expect(link).toBeGreaterThan(pw);
  expect(link).toBeGreaterThan(h.indexOf('type="submit"'));
  expect(h).not.toContain('forgot-password?');
});

test('로그인 정보가 틀리면 비밀번호 칸 아래에, 그 밖의 오류는 칸 표시 없이 알림으로', async () => {
  actionState = { error: MSG_BAD_CREDENTIALS };
  let h = await signIn();
  expect(h).toMatch(/<input[^>]*type="password"[^>]*aria-invalid="true"/);
  expect(h).toContain(`<p id="password-note" role="alert" class="text-small break-keep text-negative-strong">${MSG_BAD_CREDENTIALS}</p>`);
  expect(h.split('role="alert"')).toHaveLength(2);
  actionState = { error: MSG_RATE_LIMITED };
  h = await signIn();
  expect(h).toContain('role="alert"');
  expect(h).toContain(MSG_RATE_LIMITED);
  expect(h).not.toContain('aria-invalid');
});

test('가입 폼: 필수 동의 두 개, 연락처는 선택, 자동 채움 이름', async () => {
  const h = await signUp();
  expect(h).toMatch(/<input[^>]*name="agreeTerms"[^>]*required|<input[^>]*required[^>]*name="agreeTerms"/);
  expect(h).toMatch(/<input[^>]*name="agreePrivacy"[^>]*required|<input[^>]*required[^>]*name="agreePrivacy"/);
  expect(h).toContain('연락처 (선택)');
  expect(h).toContain('aria-describedby="privacy-consent"');
  for (const t of ['받는 정보', '쓰는 곳', '보관 기간', '거부할 권리']) expect(h).toContain(t);
  expect(h).not.toMatch(/<input[^>]*required[^>]*name="phone"|<input[^>]*name="phone"[^>]*required/);
  for (const v of ['name', 'email', 'new-password', 'tel']) expect(h).toContain(`autoComplete="${v}"`);
});

test('가입 폼에는 비밀번호 찾기 링크가 없다', async () => {
  expect(await signUp()).not.toContain('href="/forgot-password"');
});

test('재설정 성공 배너(?reset=1): RP-SUCCESS 문구, 큰 글씨', async () => {
  const h = await signIn({ reset: '1' });
  expect(h).toContain('role="status"');
  expect(h).toContain('비밀번호가 변경됐어요.');
  expect(h).toContain('새 비밀번호로 로그인해 주세요. 다른 기기에서는 다시 로그인해야 해요.');
  expect(h).not.toContain('text-success-strong">비밀번호가');
  expect(await signIn()).not.toContain('비밀번호가 변경됐어요');
});

test('인증 대기(source=login): 재설정 안내와 [비밀번호 새로 정하기]가 메일 다시 받기보다 위', async () => {
  actionState = { pendingConfirmation: true, email: 'a@b.kr', source: 'login' };
  const h = await signIn();
  expect(h).toContain('가입할 때 정한 비밀번호가 기억나지 않나요? 비밀번호를 새로 정하면 가입도 함께 끝나요.');
  expect(h).toMatch(/href="\/forgot-password">비밀번호 새로 정하기<\/a>/);
  // 재전송 영역(구분선 블록)보다 위. 안쪽 재전송 폼도 같은 목 상태를 받으므로 구분선으로 위치를 잰다.
  expect(h).toContain('메일 다시 받기</button>');
  expect(h.indexOf('href="/forgot-password"')).toBeLessThan(h.indexOf('메일 다시 받기</button>'));
  expect(h).not.toContain('forgot-password?');
});

test('가입 직후 안내(source 없음): 보조 [비밀번호 찾기] 링크, 가입 여부를 암시하는 말(이미·다시 정하기·가입도 함께) 없음', async () => {
  actionState = { pendingConfirmation: true, email: 'a@b.kr' };
  const h = await signUp();
  expect(h).toMatch(/비밀번호가 기억나지 않으면 <a class="[^"]*" href="\/forgot-password">비밀번호 찾기<\/a>를 눌러 주세요\./);
  expect(h.indexOf('메일 다시 받기</button>')).toBeLessThan(h.indexOf('href="/forgot-password"'));
  expect(h).not.toContain('가입도 함께 끝나요');
  expect(h).not.toContain('비밀번호 새로 정하기');
});

test('자동 로그아웃 이유(?ended=max|idle, 기획서 4.9): MFA-SESSION-MAX/IDLE + 관리자 경로면 WHY + NOTE, 기존 배너 대신', async () => {
  const max = await signIn({ redirect: '/admin/members', ended: 'max' });
  expect(max).toContain('role="status"');
  expect(max).toContain('로그인한 지 12시간이 지나서 로그아웃했어요. 다시 로그인해 주세요.');
  expect(max).toContain('관리자 계정은 개인정보를 지키려고 로그인 시간을 짧게 두었어요.');
  expect(max).toContain('다시 로그인하면 하던 화면으로 돌아와요. 입력하던 내용은 저장되지 않았을 수 있어요.');
  expect(max).not.toContain('로그인이 필요해요');
  const idle = await signIn({ redirect: '/my', ended: 'idle' });
  expect(idle).toContain('1시간 동안 사용하지 않아서 로그아웃했어요. 다시 로그인해 주세요.');
  expect(idle).not.toContain('관리자 계정은 개인정보를');
  // 모르는 값은 무시하고 기존 배너 그대로, redirect만 있으면 기존 배너
  for (const p of [{ redirect: '/admin', ended: 'evil' }, { redirect: '/admin' }]) {
    const h = await signIn(p);
    expect(h).toContain('로그인이 필요해요');
    expect(h).not.toContain('로그아웃했어요');
  }
});
