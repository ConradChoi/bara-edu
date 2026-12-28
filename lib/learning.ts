import { isPastDate, toKstDateKey } from '@/lib/kst';
import type { AssignmentSubmissionStatus, Lesson } from '@/lib/types';

// 내 강의실이 보여 주는 진도와 할 일. 규칙: docs/02-design/features/bara-edu-lms.renewal-5-classroom.md 「동작 규칙」
export type OverviewLesson = Pick<Lesson, 'id' | 'title' | 'hasAssignment' | 'lessonMode' | 'onlineScheduledAt'>;
export type LearningTodo = {
  kind: 'assignment' | 'assignment-again' | 'online';
  lessonId: string;
  lessonNo: number;
  lessonTitle: string;
  scheduledAt: string | null;
};
export type LearningOverview = {
  total: number;
  completed: number;
  next: { id: string; no: number; title: string } | null; // 강의가 없을 때만 null
  todos: LearningTodo[];
};

// 이어 들을 강의: 마치지 않은 첫 강의. 모두 마쳤으면 첫 강의.
export function findNextLesson<T extends { id: string }>(lessons: T[], doneIds: Set<string>): T | undefined {
  return lessons.find((l) => !doneIds.has(l.id)) ?? lessons[0];
}

export function summarizeLearning(
  lessons: OverviewLesson[],
  doneIds: Set<string>,
  assignments: Map<string, AssignmentSubmissionStatus>,
  now = new Date().toISOString()
): LearningOverview {
  const next = findNextLesson(lessons, doneIds);
  const todos: LearningTodo[] = [];
  lessons.forEach((l, i) => {
    const base = { lessonId: l.id, lessonNo: i + 1, lessonTitle: l.title };
    const submitted = assignments.get(l.id);
    if (l.hasAssignment && (!submitted || submitted === 'rejected')) {
      todos.push({ ...base, kind: submitted ? 'assignment-again' : 'assignment', scheduledAt: null });
    }
    const past = l.onlineScheduledAt !== null && isPastDate(toKstDateKey(l.onlineScheduledAt), toKstDateKey(now));
    if (l.lessonMode === 'online' && !doneIds.has(l.id) && !past) {
      todos.push({ ...base, kind: 'online', scheduledAt: l.onlineScheduledAt });
    }
  });
  return {
    total: lessons.length,
    completed: lessons.filter((l) => doneIds.has(l.id)).length,
    next: next ? { id: next.id, no: lessons.indexOf(next) + 1, title: next.title } : null,
    todos,
  };
}
