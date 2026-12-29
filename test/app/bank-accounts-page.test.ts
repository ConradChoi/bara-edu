import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';

vi.mock('@/lib/supabase/queries', () => ({
  getBankAccounts: async () => [{ id: 'b1', bankName: '시험은행', accountNumber: '110-123', accountHolder: '바라', order: 0 }],
}));
vi.mock('@/app/actions/admin-bank-accounts', () => ({ createBankAccount: vi.fn(), deleteBankAccount: vi.fn(), updateBankAccount: vi.fn() }));

import Page from '@/app/(admin)/admin/bank-accounts/page';

const render = async (search: Record<string, string> = {}) => renderToStaticMarkup((await Page({ searchParams: Promise.resolve(search) })) as ReactElement);

test('폼 안에 폼이 없고, 저장 버튼은 자기 계좌의 폼에 연결된다', async () => {
  const html = await render();
  let depth = 0;
  for (const tag of html.match(/<form\b|<\/form>/g)!) {
    depth += tag === '</form>' ? -1 : 1;
    expect(depth).toBeLessThanOrEqual(1);
  }
  expect(html).toContain('<form id="account-b1"');
  expect(html).toMatch(/<button type="submit" form="account-b1"[^>]*>저장</);
});

test('처리한 뒤 완료 안내가 보이고, 모르는 값은 무시한다', async () => {
  for (const [k, text] of [['created', '계좌를 추가했어요.'], ['updated', '수정했어요.'], ['deleted', '삭제했어요.']]) expect(await render({ success: k })).toContain(text);
  expect(await render({ success: 'zzz' })).not.toContain('bg-success/10');
});
