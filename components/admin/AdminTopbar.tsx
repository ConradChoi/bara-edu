import Link from 'next/link';
import { logout } from '@/app/actions/auth';
import LogoutForm from '@/components/layout/LogoutForm';

// 관리자 화면은 데스크톱 전용(모바일 대응 안 함). 로고는 18px 굵게, 우측 메뉴는 공개 헤더와 같은 15px
// — error-pages.md D-9.1(2026-11-29). 링크·버튼은 py-2로 클릭 높이를 키우고, 관리자 이름은 진한 글자로 링크와 구분.
export default function AdminTopbar({ adminName }: { adminName: string }) {
  return (
    <header className="flex h-[57px] items-center gap-4 border-b border-n-3 bg-n-0 px-6">
      <Link href="/admin" className="whitespace-nowrap text-lg font-bold text-indigo">
        바라 평생교육원 관리자
      </Link>
      <div className="ml-auto flex items-center gap-5">
        <Link href="/" className="whitespace-nowrap py-2 text-[15px] text-n-7">
          사이트로 이동
        </Link>
        {/* 이름은 입력값이라 길이 상한이 없다 — 길면 말줄임, 전체는 title로(QA Minor). */}
        <span title={adminName} className="max-w-[240px] truncate text-[15px] font-medium text-n-9">
          {adminName}
        </span>
        <LogoutForm action={logout}>
          <button type="submit" className="whitespace-nowrap py-2 text-[15px] text-n-7">
            로그아웃
          </button>
        </LogoutForm>
      </div>
    </header>
  );
}
