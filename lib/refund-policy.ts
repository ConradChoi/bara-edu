import { unstable_rethrow } from 'next/navigation';
import { getLegalDocument } from '@/lib/supabase/queries';

// 환불정책은 관리자가 CMS에서 게시해야 있는 문서다. 게시된 문서가 있을 때만 링크를 보여 준다
// (대표 요청, 2026-09-15). CMS의 slug는 반드시 `refund-policy`여야 한다.
// 조회가 실패해도 부르는 화면은 떠야 하므로 링크만 뺀다(QA Major-1, 2026-11-28).
export async function hasRefundPolicy(): Promise<boolean> {
  try {
    return Boolean(await getLegalDocument('refund-policy'));
  } catch (err) {
    unstable_rethrow(err);
    console.error('[refund-policy] lookup failed', err);
    return false;
  }
}
