// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, expect, test, vi } from 'vitest';
import PendingClaimNotice from '@/components/auth/PendingClaimNotice';
import LogoutForm from '@/components/layout/LogoutForm';
import WithdrawForm from '@/components/mypage/WithdrawForm';
import { clearSelfcheckDraft, DRAFT_KEY, DRAFT_TTL_MS, LEGACY_DRAFT_KEYS, PENDING_CLAIM_KEY, sweepExpiredDraft } from '@/components/diagnosis/selfcheck-draft';

const V = 'shape-v1';
const NOW = 1_800_000_000_000;
const save = (savedAt: number) => window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ version: V, savedAt, fields: { name: '홍길동' } }));

beforeEach(() => window.localStorage.clear());

test('로그아웃: v2 초안과 옛 키를 모두 지운다', () => {
  save(NOW);
  for (const k of LEGACY_DRAFT_KEYS) window.localStorage.setItem(k, 'x');
  clearSelfcheckDraft();
  expect(window.localStorage.getItem(DRAFT_KEY)).toBeNull();
  for (const k of LEGACY_DRAFT_KEYS) expect(window.localStorage.getItem(k)).toBeNull();
});

test('공개 화면 마운트: 24시간 지난 초안은 지우고, 유효한 초안은 남긴다', () => {
  save(NOW - DRAFT_TTL_MS - 1);
  sweepExpiredDraft(V, NOW);
  expect(window.localStorage.getItem(DRAFT_KEY)).toBeNull();
  save(NOW - 1000);
  sweepExpiredDraft(V, NOW);
  expect(window.localStorage.getItem(DRAFT_KEY)).not.toBeNull();
});

test.each([
  ['로그아웃', LogoutForm],
  ['회원 탈퇴', WithdrawForm],
])('%s: 보낼 때 초안과 결과로 돌아가는 힌트를 모두 지운다', async (_n, Form) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  save(NOW);
  window.localStorage.setItem(PENDING_CLAIM_KEY, JSON.stringify({ token: 't', savedAt: NOW }));
  const host = document.body.appendChild(document.createElement('div'));
  const root = createRoot(host);
  await act(async () => root.render(createElement(Form as typeof LogoutForm, { action: () => {} } as Parameters<typeof LogoutForm>[0], 'x')));
  await act(async () => void host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  expect(window.localStorage.length).toBe(0);
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

test('가입 뒤 안내: 24시간 안의 힌트만 보이고, 자동으로 옮기지 않으며, 본인이 아니라고 하면 힌트를 지운다', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.body.appendChild(document.createElement('div'));
  const show = async (savedAt: number) => {
    window.localStorage.setItem(PENDING_CLAIM_KEY, JSON.stringify({ token: 'tok', savedAt }));
    const root = createRoot(host);
    await act(async () => root.render(createElement(PendingClaimNotice)));
    return root;
  };
  let root = await show(Date.now() - DRAFT_TTL_MS - 1);
  expect(host.textContent).toBe('');
  await act(async () => root.unmount());
  sweepExpiredDraft(V, Date.now());
  expect(window.localStorage.getItem(PENDING_CLAIM_KEY)).toBeNull();

  root = await show(Date.now());
  expect(host.querySelector('a')!.getAttribute('href')).toBe('/selfcheck/result/tok');
  expect(window.location.pathname).toBe('/');
  await act(async () => host.querySelector('button')!.click());
  expect(host.textContent).toBe('');
  expect(window.localStorage.getItem(PENDING_CLAIM_KEY)).toBeNull();
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
