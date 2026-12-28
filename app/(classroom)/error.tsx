'use client';

import ErrorPanel from '@/components/error/ErrorPanel';
import ErrorHeader from '@/components/layout/ErrorHeader';

// E-500-U: 강의실 화면의 렌더링 예외. 바닥글은 그룹 레이아웃이 유지한다.
export default function ClassroomError(props: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return (
    <>
      <ErrorHeader />
      <main className="flex-1">
        <ErrorPanel {...props} />
      </main>
    </>
  );
}
