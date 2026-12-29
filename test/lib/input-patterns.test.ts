import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

// 브라우저는 pattern을 v 플래그로 해석한다. 이때 무효인 식은 조용히 무시되어 입력 검사가 되지 않는다(예: [a-z0-9-]).
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : f.name.endsWith('.tsx') ? [join(dir, f.name)] : []));
const found = [...files('app'), ...files('components')].flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\bpattern="([^"]+)"/g)].map((m) => [f, m[1]] as const));

test('입력 칸의 pattern은 모두 브라우저에서 유효하다', () => {
  expect(found.length).toBeGreaterThan(4);
  for (const [file, pattern] of found) expect(() => new RegExp(`^(?:${pattern})$`, 'v'), `${file} ${pattern}`).not.toThrow();
});
