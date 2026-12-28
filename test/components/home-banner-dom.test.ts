// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import HomeHero from '@/components/home/HomeHero';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let box: HTMLDivElement;
const banner = (n: number) => ({ id: `${n}`, title: `배너${n}`, body: null, linkLabel: '보기', linkUrl: `/b${n}`, imageUrl: n === 1 ? '/banner-image/1' : null, isActive: true, updatedAt: 'x' });
const render = (n: number) => act(() => root.render(createElement(HomeHero, { isLoggedIn: false, banners: Array.from({ length: n }, (_, i) => banner(i + 1)) })));

beforeEach(() => {
  box = document.body.appendChild(document.createElement('div'));
  root = createRoot(box);
});
afterEach(() => { act(() => root.unmount()); box.remove(); });

test('배너가 없으면 기본 배너, 화면 제목(h1)은 언제나 하나', () => {
  render(0);
  expect(box.querySelector('h1')!.textContent).toContain('배우고 익혀서');
  expect(box.querySelector('a[href="/courses"]')).not.toBeNull();
  render(2);
  expect(box.querySelectorAll('h1')).toHaveLength(1);
  expect(box.textContent).not.toContain('배우고 익혀서');
});

test('배너가 하나면 넘기기 단추가 없다', () => {
  render(1);
  expect(box.querySelector('[aria-label="다음 배너"]')).toBeNull();
  expect(box.querySelector('img')!.getAttribute('src')).toBe('/banner-image/1');
});

test('넘기기: 옮긴 자리의 배너만 쓸 수 있고, 처음에서 이전을 누르면 마지막으로 간다', () => {
  render(3);
  const track = box.querySelector('ul')!;
  Object.defineProperty(track, 'clientWidth', { value: 100 });
  track.scrollTo = vi.fn(({ left }: { left: number }) => { track.scrollLeft = left; track.dispatchEvent(new Event('scroll')); }) as never;
  const live = () => [...track.children].findIndex((li) => !li.hasAttribute('inert'));
  const press = (name: string) => act(() => box.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`)!.click());
  expect(live()).toBe(0);
  press('이전 배너');
  expect(live()).toBe(2);
  expect(box.textContent).toContain('배너 3개 중 3번째');
  press('다음 배너');
  expect(live()).toBe(0);
});
