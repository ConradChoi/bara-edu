import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, test, vi } from 'vitest';

const nav = vi.hoisted(() => ({ path: '/admin' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));

import AdminSidebar from '@/components/admin/AdminSidebar';

const html = (showSecurity = false) => renderToStaticMarkup(createElement(AdminSidebar, { showSecurity }));
const current = () => [...html().matchAll(/aria-current="page"[^>]*>([^<]+)</g)].map((m) => m[1]);
beforeEach(() => {
  nav.path = '/admin';
});

test('메뉴 14개가 묶음 제목 아래에 한 번씩 있다', () => {
  const out = html();
  expect([...out.matchAll(/<p id="admin-nav-\d"[^>]*>([^<]+)</g)].map((m) => m[1])).toEqual(['신청·결제', '강좌', '학습·수료', '회원', '자가진단', '사이트']);
  const links = [...out.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  expect(links).toHaveLength(14);
  expect(new Set(links).size).toBe(14);
});

test('내 보안 설정은 지원할 때만 보인다', () => {
  expect(html()).not.toContain('/admin/security');
  expect(html(true)).toContain('내 계정');
});

test('지금 메뉴 하나만 켜진다', () => {
  expect(current()).toEqual(['대시보드']);
  nav.path = '/admin/members/abc';
  expect(current()).toEqual(['회원 관리']);
  nav.path = '/admin/selfcheck/leads';
  expect(current()).toEqual(['강사과정 문의']);
  nav.path = '/admin/selfcheck/abc';
  expect(current()).toEqual(['진단 결과 조회']);
});
