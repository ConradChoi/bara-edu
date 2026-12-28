import type { ReactNode } from 'react';
import Link from 'next/link';
import { logout } from '@/app/actions/auth';
import LogoutForm from '@/components/layout/LogoutForm';
import { FOCUS } from '@/components/ui/Button';
import ProgressBar from '@/components/ui/ProgressBar';

// 강의실 공통 틀: 짧은 머리글 + 본문 + 옆 목록. 1024px 미만은 목록이 본문 아래로 온다.
export default function ClassroomShell({
  courseTitle,
  progress,
  aside,
  children,
}: {
  courseTitle: string;
  progress?: { completed: number; total: number };
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex min-h-[60px] max-w-[1440px] items-center gap-4 px-5 py-2 lg:min-h-[72px] lg:px-10">
          <Link href="/my" className={`inline-flex min-h-11 shrink-0 items-center rounded-tag text-body-strong text-brand-700 hover:underline ${FOCUS}`}>
            나가기
          </Link>
          <p className="min-w-0 flex-1 break-keep text-body-strong text-ink lg:text-title-4">{courseTitle}</p>
          {progress && progress.total > 0 && (
            <div className="hidden shrink-0 items-center gap-3.5 md:flex">
              <p className="text-body text-ink-body">
                {progress.total}강 중 {progress.completed}강 완료
              </p>
              <div className="w-[120px] lg:w-[200px]">
                <ProgressBar value={(progress.completed / progress.total) * 100} />
              </div>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1440px] flex-1 pb-12 lg:grid lg:grid-cols-[minmax(0,1fr)_364px] lg:items-start lg:gap-9 lg:px-10 lg:pb-20 lg:pt-8">
        <div className="min-w-0">{children}</div>
        <div className="mt-10 flex flex-col gap-3 px-5 lg:mt-0 lg:px-0">
          {aside && <aside className="lg:rounded-panel lg:border lg:border-line lg:p-[22px]">{aside}</aside>}
          {/* 함께 쓰는 컴퓨터에서 바로 나갈 수 있게 한다(사이트 머리글이 없는 화면). */}
          <LogoutForm action={logout}>
            <button type="submit" className={`min-h-11 cursor-pointer rounded-tag text-body text-ink-body hover:text-brand-700 hover:underline lg:px-[22px] ${FOCUS}`}>
              로그아웃
            </button>
          </LogoutForm>
        </div>
      </main>
    </>
  );
}
