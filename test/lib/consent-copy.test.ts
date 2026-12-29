import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { applyConsent, applyNoticeVersion, SIGNUP_CONSENT, SIGNUP_NOTICE_VERSION } from '@/data/consent-copy';

// 동의 기록에는 문구가 아니라 버전만 남는다. 문구를 바꾸고 버전을 그대로 두면 옛 기록이 무엇에 동의한 것인지 알 수 없게 된다.
// 이 테스트가 실패하면: 버전을 올리고(예: signup-v2) 아래에 새 짝을 더한다. 이미 있는 짝은 고치지 않는다.
const PINNED: Record<string, string> = {
  'signup-v1': '51f4939ebe729577',
  'apply-certificate-v1': '3cac446d7016367b',
  'apply-basic-v1': 'b8c98311aa78bc35',
};
const hash = (v: unknown) => createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16);

test('안내 문구와 버전의 짝이 그대로다', () => {
  for (const [version, copy] of [
    [SIGNUP_NOTICE_VERSION, SIGNUP_CONSENT],
    [applyNoticeVersion(true), applyConsent(true)],
    [applyNoticeVersion(false), applyConsent(false)],
  ] as const) {
    expect(version).toMatch(/^[a-z0-9-]{1,40}$/); // API가 받는 형식
    expect(hash(copy), version).toBe(PINNED[version]);
  }
});
