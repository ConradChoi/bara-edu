import { expect, test, vi } from 'vitest';
import { isValidElement, type ReactElement, type ReactNode } from 'react';

vi.mock('@/lib/db/server', () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }));

import RootPage from '@/app/(public)/page';

test('예전 「신청방법」 주소(/#apply-guide)가 갈 구역이 남아 있다', async () => {
  vi.stubEnv('NEXT_PUBLIC_IS_OPEN', 'true');
  const page = (await RootPage()) as ReactElement<{ children: ReactNode[] }>;
  const ids = page.props.children.map((c) => (isValidElement<{ id?: string }>(c) ? c.props.id : undefined));
  expect(ids).toContain('apply-guide');
  vi.unstubAllEnvs();
});
