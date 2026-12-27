// @vitest-environment jsdom
import { act, createElement, type ComponentProps, type FormEvent } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test } from 'vitest';
import HeaderMenu from '@/components/layout/HeaderMenu';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let box: HTMLDivElement;
const button = () => box.querySelector('button')!;
const panel = () => document.getElementById(button().getAttribute('aria-controls')!)!;
const open = () => act(() => button().click());

beforeEach(() => {
  box = document.body.appendChild(document.createElement('div'));
  root = createRoot(box);
  act(() =>
    root.render(
      createElement(
        HeaderMenu,
        { label: '메뉴', buttonClassName: '', panelClassName: '' } as ComponentProps<typeof HeaderMenu>,
        createElement('a', { href: '#x' }, '링크'),
        createElement('form', { onSubmit: (e: FormEvent) => e.preventDefault() }, createElement('button', { type: 'submit' }, '로그아웃'))
      )
    )
  );
});
afterEach(() => {
  act(() => root.unmount());
  box.remove();
});

test('처음에는 닫혀 있고 버튼으로 열고 닫는다', () => {
  expect(panel().hidden).toBe(true);
  open();
  expect(panel().hidden).toBe(false);
  expect(button().getAttribute('aria-expanded')).toBe('true');
  open();
  expect(panel().hidden).toBe(true);
});

test('Esc로 닫으면 버튼으로 초점이 돌아온다', () => {
  open();
  panel().querySelector('a')!.focus();
  act(() => void document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  expect(panel().hidden).toBe(true);
  expect(document.activeElement).toBe(button());
});

test('바깥을 누르거나, 링크를 고르거나, 폼(로그아웃)을 보내면 닫힌다', () => {
  open();
  act(() => void document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })));
  expect(panel().hidden).toBe(true);
  open();
  act(() => panel().querySelector('a')!.click());
  expect(panel().hidden).toBe(true);
  open();
  act(() => panel().querySelector('button')!.click());
  expect(panel().hidden).toBe(true);
});
