import { expect, test, vi } from 'vitest';

const rpc = vi.fn(() => ({ maybeSingle: async () => ({ data: null, error: null }) }));
vi.mock('@/lib/db/server', () => ({ createClient: async () => ({ rpc }) }));
import { getDiagnosisSummary } from '@/lib/supabase/diagnosis-queries';

test('형식이 틀린 결과 주소는 DB에 묻지 않고 없음으로 본다', async () => {
  expect(await getDiagnosisSummary('abc')).toBeNull();
  expect(rpc).not.toHaveBeenCalled();
  await getDiagnosisSummary('11111111-2222-3333-4444-555555555555');
  expect(rpc).toHaveBeenCalledOnce();
});
