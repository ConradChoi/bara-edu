import type { Category, Course } from '@/lib/types';

export const KEYWORD_MAX = 50;

export const cleanKeyword = (value: string | string[] | undefined) =>
  (typeof value === 'string' ? value : '').replace(/\s+/g, ' ').trim().slice(0, KEYWORD_MAX).trim();

// 맥에서 적은 한글은 자모가 풀려 올 수 있어(NFD) 모아서 견준다.
const fold = (text: string) => text.normalize('NFC').toLowerCase();

// 띄어 쓴 낱말이 모두 들어 있는 강좌만 남기고, 이름에 다 들어 있는 강좌를 앞에 둔다. 강좌 글의 띄어쓰기는 무시한다.
export function filterCourses(courses: Course[], categories: Category[], keyword: string): Course[] {
  const words = fold(keyword).split(' ').filter(Boolean);
  if (words.length === 0) return courses;

  const byId = new Map(categories.map((c) => [c.id, c]));
  const categoryNames = (id: string) => {
    const names: string[] = [];
    for (let c = byId.get(id); c; c = c.parentId ? byId.get(c.parentId) : undefined) names.push(c.name);
    return names;
  };

  const compact = (t: string | null | undefined) => fold(t ?? '').replace(/\s+/g, '');
  const inTitle = (c: Course) => words.every((w) => compact(c.title).includes(w));

  const found = courses.filter((c) => {
    // 칸마다 줄로 나눠, 서로 다른 칸의 글이 이어져 엉뚱하게 맞는 일을 막는다.
    const text = [c.title, c.description, c.instructor, ...categoryNames(c.categoryId)]
      .map(compact)
      .join('\n');
    return words.every((w) => text.includes(w));
  });
  return [...found.filter(inTitle), ...found.filter((c) => !inTitle(c))];
}
