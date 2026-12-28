import { expect, test } from 'vitest';
import { cleanKeyword, filterCourses, KEYWORD_MAX } from '@/lib/course-search';
import type { Category, Course } from '@/lib/types';

const cats = [
  { id: 'a', name: '자격증', parentId: null },
  { id: 'a1', name: '심리', parentId: 'a' },
  { id: 'b', name: 'IT·디지털', parentId: null },
] as Category[];
const courses = [
  { id: '1', title: '도형기질활용지도자 2급', description: '기질 검사', instructor: '홍길동', categoryId: 'a1' },
  { id: '2', title: 'AI 데이터분석 과정', description: null, instructor: '', categoryId: 'b' },
] as unknown as Course[];
const find = (k: string) => filterCourses(courses, cats, cleanKeyword(k)).map((c) => c.id).join();

test('이름·소개·강사·분야(위 분야 포함)에서 찾는다', () => {
  for (const k of ['도형', '검사', '길동', '심리', '자격증']) expect(find(k)).toBe('1');
  expect(find('디지털')).toBe('2');
});

test('대소문자·띄어쓰기·풀린 자모를 가리지 않고, 낱말은 모두 맞아야 한다', () => {
  expect(find('ai')).toBe('2');
  expect(find('데이터 분석')).toBe('2');
  expect(find('ai데이터')).toBe('2');
  expect(find('도형'.normalize('NFD'))).toBe('1');
  expect(find('도형 디지털')).toBe('');
});

test('빈 검색어는 전부, 다른 칸의 글이 이어져 맞지는 않는다, 특수문자도 글자로 본다', () => {
  expect(find('  ')).toBe('1,2');
  expect(find('2급기질')).toBe('');
  expect(find('.*')).toBe('');
});

test('검색어 다듬기: 빈칸 정리, 길이 제한, 여러 값은 무시', () => {
  expect(cleanKeyword('  도형   심리 ')).toBe('도형 심리');
  expect(cleanKeyword('가'.repeat(80))).toHaveLength(KEYWORD_MAX);
  expect(cleanKeyword(['a', 'b'])).toBe('');
  expect(cleanKeyword(undefined)).toBe('');
});

test('이름이 맞는 강좌가 소개만 맞는 강좌보다 앞에 온다', () => {
  const list = [{ ...courses[1], description: '도형 이야기' }, courses[0]];
  expect(filterCourses(list, cats, '도형').map((c) => c.id)).toEqual(['1', '2']);
});
