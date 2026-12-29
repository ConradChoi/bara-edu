import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { DELETE_REASONS, MEMBER_ERROR, needsIdentity } from '@/lib/member-delete';

test('삭제 사유 값이 API와 같다', () => {
  const src = readFileSync('api/src/auth/member-admin.ts', 'utf8');
  const api = [...src.match(/DELETE_REASONS = \[([^\]]+)\]/)![1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
  expect(DELETE_REASONS.map((r) => r.value)).toEqual(api);
  const identity = [...src.match(/IDENTITY_REASONS[^=]*= \[([^\]]+)\]/)![1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
  expect(api.filter(needsIdentity)).toEqual(identity);
});

test('API가 돌려주는 오류마다 안내 문구가 있다', () => {
  for (const k of ['not_checked', 'memo_required', 'memo_length', 'memo_has_pii', 'has_history', 'target_is_admin', 'photo_failed', 'log_failed']) expect(MEMBER_ERROR[k], k).toBeTruthy();
});
