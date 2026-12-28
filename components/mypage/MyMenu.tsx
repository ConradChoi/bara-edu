import Link from 'next/link';
import { FOCUS } from '@/components/ui/Button';

export const MY_TABS = [
  { key: 'courses', label: '내 강좌' },
  { key: 'applications', label: '신청 내역' },
  { key: 'certificates', label: '수료증' },
  // 개인정보처리방침이 이 이름으로 안내한다. 바꾸려면 처리방침과 같은 날 바꾼다.
  { key: 'diagnosis', label: '자가진단내역' },
  { key: 'profile', label: '내 정보' },
] as const;
export type MyTab = (typeof MY_TABS)[number]['key'];

// 예전 주소(대시보드·수강내역·정보수정·비밀번호 변경)도 맞는 메뉴로 연다.
const OLD_PROFILE_TABS = ['edit-info', 'password'];

export function resolveMyTab(tab: string | undefined, hasAccountMessage: boolean): MyTab {
  if (!tab) return hasAccountMessage ? 'profile' : 'courses';
  return MY_TABS.find((t) => t.key === tab)?.key ?? (OLD_PROFILE_TABS.includes(tab) ? 'profile' : 'courses');
}

// 1024px 미만은 옆으로 넘기는 알약 메뉴, 이상은 왼쪽 세로 메뉴다.
// scroll-initial-target: 지금 메뉴가 화면 밖이면 보이게 밀어 둔다(모르는 브라우저는 처음 위치 그대로).
export default function MyMenu({ current }: { current: MyTab }) {
  return (
    <nav aria-label="내 강의실 메뉴" className="max-lg:-mx-5 max-lg:overflow-x-auto max-lg:px-5 max-lg:py-1">
      <ul className="flex gap-2 max-lg:w-max lg:flex-col lg:gap-0.5 lg:rounded-panel lg:border lg:border-line lg:bg-white lg:p-2">
        {MY_TABS.map((t) => (
          <li key={t.key}>
            <Link
              href={`/my?tab=${t.key}`}
              aria-current={t.key === current ? 'page' : undefined}
              className={`flex min-h-11 items-center whitespace-nowrap rounded-full border px-[18px] text-body-strong lg:min-h-12 lg:rounded-control lg:border-transparent lg:px-4 ${FOCUS} ${
                t.key === current
                  ? '[scroll-initial-target:nearest] border-brand-700 bg-brand-700 text-white lg:bg-brand-100 lg:text-brand-700'
                  : 'border-line-strong bg-white text-ink hover:bg-brand-50 hover:text-brand-700'
              }`}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
