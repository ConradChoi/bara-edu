import type { Category } from '@/lib/types';

// 하위 분야가 속한 최상위 분야. 위쪽 분야를 찾지 못하면(꺼 둔 분야 등) undefined.
export function findTopCategory(categories: Category[], id: string | null | undefined): Category | undefined {
  let current = categories.find((c) => c.id === id);
  while (current?.parentId) {
    const parentId: string = current.parentId;
    current = categories.find((c) => c.id === parentId);
  }
  return current;
}
