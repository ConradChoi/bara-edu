import { expect, test } from 'vitest';
import { findNextLesson, summarizeLearning, type OverviewLesson } from '@/lib/learning';

const lesson = (id: string, o: Partial<OverviewLesson> = {}): OverviewLesson => ({
  id, title: `제목${id}`, hasAssignment: false, lessonMode: 'video', onlineScheduledAt: null, ...o,
});
const NOW = '2026-12-28T01:00:00.000Z';

test('이어 들을 강의: 마치지 않은 첫 강의, 모두 마쳤으면 첫 강의, 강의가 없으면 없음', () => {
  const l = [lesson('a'), lesson('b'), lesson('c')];
  expect(findNextLesson(l, new Set(['a', 'c']))?.id).toBe('b');
  expect(findNextLesson(l, new Set(['a', 'b', 'c']))?.id).toBe('a');
  expect(findNextLesson([], new Set())).toBeUndefined();
  expect(summarizeLearning([], new Set(), new Map(), NOW)).toEqual({ total: 0, completed: 0, next: null, todos: [] });
});

test('과제: 안 냈거나 반려되면 할 일, 검토 중·승인은 아님', () => {
  const l = ['a', 'b', 'c', 'd'].map((id) => lesson(id, { hasAssignment: true }));
  const r = summarizeLearning(l, new Set(['a', 'b', 'c', 'd']), new Map([['b', 'rejected'], ['c', 'submitted'], ['d', 'approved']]), NOW);
  expect(r.todos.map((t) => [t.lessonNo, t.kind])).toEqual([[1, 'assignment'], [2, 'assignment-again']]);
});

test('온라인 수업: 한국 날짜로 오늘까지는 보이고, 어제 것과 마친 것은 빠진다', () => {
  const l = [
    lesson('today', { lessonMode: 'online', onlineScheduledAt: '2026-12-27T15:30:00.000Z' }), // KST 12/28 00:30
    lesson('yesterday', { lessonMode: 'online', onlineScheduledAt: '2026-12-27T14:30:00.000Z' }), // KST 12/27 23:30
    lesson('nodate', { lessonMode: 'online' }),
    lesson('done', { lessonMode: 'online' }),
  ];
  const r = summarizeLearning(l, new Set(['done']), new Map(), NOW);
  expect(r.todos.map((t) => t.lessonId)).toEqual(['today', 'nodate']);
  expect(r).toMatchObject({ total: 4, completed: 1, next: { id: 'today', no: 1 } });
});
