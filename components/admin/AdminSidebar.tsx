'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Item = { href: string; label: string };

// 묶음 기준: docs/02-design/features/bara-edu-lms.admin-member-hide-delete.md 1장
const NAV_GROUPS: { title?: string; items: Item[] }[] = [
  { items: [{ href: '/admin', label: '대시보드' }] },
  {
    title: '신청·결제',
    items: [
      { href: '/admin/enrollments', label: '신청·입금 관리' },
      { href: '/admin/bank-accounts', label: '계좌정보 관리' },
    ],
  },
  {
    title: '강좌',
    items: [
      { href: '/admin/courses', label: '강좌 관리' },
      { href: '/admin/categories', label: '카테고리 관리' },
      { href: '/admin/exam-bank', label: '문제은행 관리' },
    ],
  },
  {
    title: '학습·수료',
    items: [
      { href: '/admin/assignments', label: '과제 검토' },
      { href: '/admin/certificates', label: '수료 관리' },
    ],
  },
  {
    title: '회원',
    items: [
      { href: '/admin/members', label: '회원 관리' },
      { href: '/admin/operators', label: '운영자 관리' },
    ],
  },
  {
    title: '자가진단',
    items: [
      { href: '/admin/selfcheck', label: '진단 결과 조회' },
      { href: '/admin/selfcheck/leads', label: '강사과정 문의' },
    ],
  },
  {
    title: '사이트',
    items: [
      { href: '/admin/banners', label: '배너 관리' },
      { href: '/admin/cms', label: '약관·정책 CMS' },
    ],
  },
];

// 활성 메뉴 표시를 위해 usePathname()만 쓰는 최소한의 client 컴포넌트
// (이 프로젝트는 client 컴포넌트를 최소화하는 컨벤션이지만, 사이드바 활성 상태 표시는
// 서버 컴포넌트만으로 할 수 없어 예외로 둔다).
// 내 보안 설정(2단계 인증, 기획서 3.5): 옛 API와 함께 도는 동안(경로 없음)은 숨긴다(배포 순서 호환).
const SECURITY_GROUP = { title: '내 계정', items: [{ href: '/admin/security', label: '내 보안 설정' }] };

export default function AdminSidebar({ showSecurity = false }: { showSecurity?: boolean }) {
  const pathname = usePathname();
  const groups = showSecurity ? [...NAV_GROUPS, SECURITY_GROUP] : NAV_GROUPS;

  return (
    <nav aria-label="관리자 메뉴" className="flex w-[200px] shrink-0 flex-col gap-4 border-r border-n-3 bg-n-0 p-4">
      {groups.map(({ title, items }, i) => (
        <div key={title ?? 'top'} className="flex flex-col gap-1">
          {title && (
            <p id={`admin-nav-${i}`} className="px-3 pb-0.5 text-[12px] font-semibold text-n-6">
              {title}
            </p>
          )}
          <ul aria-labelledby={title && `admin-nav-${i}`} className="flex flex-col gap-0.5">
            {items.map((item) => {
              const active = isActive(item.href, pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`block rounded-md px-3 py-2 text-[13px] font-medium ${active ? 'bg-indigo/10 text-indigo' : 'text-n-8 hover:bg-n-1'}`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

// `/admin/selfcheck/leads`는 `/admin/selfcheck` 아래 주소라, 두 메뉴가 함께 켜지지 않게 따로 가른다.
function isActive(href: string, pathname: string): boolean {
  if (href === '/admin') return pathname === '/admin';
  if (href === '/admin/selfcheck' && pathname.startsWith('/admin/selfcheck/leads')) return false;
  return pathname.startsWith(href);
}
