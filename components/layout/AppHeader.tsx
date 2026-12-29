import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { logout } from '@/app/actions/auth';
import SearchForm from '@/components/courses/SearchForm';
import LogoutForm from '@/components/layout/LogoutForm';
import { FOCUS } from '@/components/ui/Button';
import Logo from '@/components/ui/Logo';
import MenuButton from '@/components/ui/MenuButton';
import { UserIcon } from '@/components/ui/icons';
import { phoneHref, siteConfig } from '@/data/site-config';
import { getActiveCategoryTree } from '@/lib/supabase/queries';

// 리뉴얼 머리글. 기준: docs/02-design/features/bara-edu-lms.renewal-1-foundation.md
// 1024px 미만은 모바일(60px, 위에 고정), 이상은 PC(상담·회원 줄, 로고 줄, 메뉴 줄)이다.
const NAV_CATEGORY_LIMIT = 5;
const TOP_LINK = `inline-flex min-h-11 items-center rounded-tag text-small text-ink-body hover:text-brand-700 hover:underline ${FOCUS}`;
const NAV_LINK = `inline-flex min-h-11 items-center whitespace-nowrap rounded-tag text-[18px] font-semibold tracking-[-0.01em] text-ink hover:text-brand-700 ${FOCUS}`;
const PANEL_LINK = `flex min-h-12 w-full items-center rounded-control px-3 text-left text-body-lg text-ink hover:bg-brand-50 hover:text-brand-700 ${FOCUS}`;

// 분야 조회가 실패해도 머리글은 떠야 한다(분야만 빠진다).
async function getTopCategories(): Promise<{ id: string; name: string }[]> {
  try {
    return (await getActiveCategoryTree()).filter((c) => c.depth === 1);
  } catch (err) {
    unstable_rethrow(err);
    console.error('[header] category lookup failed', err);
    return [];
  }
}

export default async function AppHeader({ kind }: { kind: 'public' | 'user' }) {
  const categories = await getTopCategories();

  const categoryLinks = [{ id: '', name: '전체 강좌' }, ...categories].map((c) => (
    <li key={c.id}>
      <Link href={c.id ? `/courses?category=${c.id}` : '/courses'} className={PANEL_LINK}>
        {c.name}
      </Link>
    </li>
  ));

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white lg:static">
      <div className="hidden bg-surface-subtle lg:block">
        <div className="mx-auto flex max-w-[1248px] items-center justify-between px-6 text-small text-ink-body">
          <p>
            상담{' '}
            <a href={phoneHref} className={TOP_LINK}>
              {siteConfig.phone}
            </a>{' '}
            · {siteConfig.supportHours}
          </p>
          <div className="flex gap-[22px]">
            {kind === 'user' ? (
              <LogoutForm action={logout}>
                <button type="submit" className={`cursor-pointer ${TOP_LINK}`}>
                  로그아웃
                </button>
              </LogoutForm>
            ) : (
              <>
                <Link href="/sign-in" className={TOP_LINK}>
                  로그인
                </Link>
                <Link href="/sign-up" className={TOP_LINK}>
                  회원가입
                </Link>
              </>
            )}
            {/* 「내 강의실」과 같은 화면. 약관과 자가진단 동의 문구가 「마이페이지」로 안내해 이름을 남긴다. */}
            {kind === 'user' && (
              <Link href="/my" className={TOP_LINK}>
                마이페이지
              </Link>
            )}
            <Link href="/guide#contact" className={TOP_LINK}>
              고객센터
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto flex h-[60px] max-w-[1248px] items-center justify-between px-5 lg:grid lg:h-[92px] lg:grid-cols-[1fr_minmax(0,480px)_1fr] lg:gap-6 lg:px-6">
        <Link href="/" className={`inline-flex min-h-11 shrink-0 items-center rounded-tag lg:justify-self-start ${FOCUS}`}>
          <Logo />
        </Link>
        <div className="hidden lg:block">
          <SearchForm placeholder="배우고 싶은 강좌를 검색해 보세요" />
        </div>
        {/* PC의 「내 강의실」은 메뉴 줄 오른쪽 끝에 있다 */}
        <div className="-mr-2 flex shrink-0 items-center lg:hidden">
          <Link
            href="/my"
            aria-label="내 강의실"
            className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-tag text-ink hover:text-brand-700 ${FOCUS}`}
          >
            <UserIcon className="h-[26px] w-[26px]" />
          </Link>
          <div>
            <MenuButton
              label="메뉴"
              look="icon"
              buttonClassName={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-tag text-ink ${FOCUS}`}
              panelClassName="absolute inset-x-0 top-full max-h-[calc(100dvh-60px)] overflow-y-auto border-y border-line bg-white px-5 py-4 shadow-md"
            >
              <nav aria-label="모바일 메뉴">
                <p className="px-3 text-small-strong text-ink-muted">강좌 분야</p>
                <ul className="mt-1">{categoryLinks}</ul>
                <ul className="mt-3 border-t border-line pt-3">
                  <li>
                    <Link href="/selfcheck" className={PANEL_LINK}>
                      무료 자가진단
                    </Link>
                  </li>
                  <li>
                    <Link href="/guide" className={PANEL_LINK}>
                      이용 안내
                    </Link>
                  </li>
                  {kind === 'user' ? (
                    <>
                      <li>
                        <Link href="/my" className={PANEL_LINK}>
                          마이페이지
                        </Link>
                      </li>
                      <li>
                        <LogoutForm action={logout}>
                          <button type="submit" className={`cursor-pointer ${PANEL_LINK}`}>
                            로그아웃
                          </button>
                        </LogoutForm>
                      </li>
                    </>
                  ) : (
                    <>
                      <li>
                        <Link href="/sign-in" className={PANEL_LINK}>
                          로그인
                        </Link>
                      </li>
                      <li>
                        <Link href="/sign-up" className={PANEL_LINK}>
                          회원가입
                        </Link>
                      </li>
                    </>
                  )}
                </ul>
                <p className="mt-3 border-t border-line px-3 pt-3 text-small text-ink-body">
                  상담{' '}
                  <a href={phoneHref} className={`${TOP_LINK} font-semibold`}>
                    {siteConfig.phone}
                  </a>
                  <br />
                  {siteConfig.supportHours}
                </p>
              </nav>
            </MenuButton>
          </div>
        </div>
      </div>

      <nav aria-label="주 메뉴" className="mx-auto hidden max-w-[1248px] items-start gap-x-8 px-6 lg:flex">
        {/* 분야 이름이 길어 줄이 바뀌어도 「내 강의실」은 첫 줄 오른쪽에 남는다 */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-8 xl:gap-x-10">
          <div className="relative">
            <MenuButton
              label="전체 분야"
              buttonClassName={`inline-flex h-[60px] cursor-pointer items-center gap-2.5 whitespace-nowrap bg-brand-700 pl-5 pr-6 text-button text-white ${FOCUS}`}
              panelClassName="absolute left-0 top-full z-10 w-[260px] rounded-b-card border border-line bg-white p-2 shadow-md"
            >
              <ul>{categoryLinks}</ul>
            </MenuButton>
          </div>
          {categories.slice(0, NAV_CATEGORY_LIMIT).map((c, i) => (
            <Link key={c.id} href={`/courses?category=${c.id}`} className={i < 3 ? NAV_LINK : `${NAV_LINK} max-xl:hidden`}>
              {c.name}
            </Link>
          ))}
          <Link href="/selfcheck" className={NAV_LINK}>
            무료 자가진단
          </Link>
          <Link href="/guide" className={NAV_LINK}>
            이용 안내
          </Link>
        </div>
        <Link href="/my" className={`h-[60px] shrink-0 gap-2 ${NAV_LINK}`}>
          <UserIcon className="h-6 w-6" />
          내 강의실
        </Link>
      </nav>
    </header>
  );
}
