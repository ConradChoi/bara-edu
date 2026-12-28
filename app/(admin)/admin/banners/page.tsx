import type { Metadata } from 'next';
import { createBanner, deleteBanner, moveBanner, setBannerActive, updateBanner } from '@/app/actions/admin-banners';
import BannerForm from '@/components/admin/BannerForm';
import BannerImageField from '@/components/admin/BannerImageField';
import Notice from '@/components/admin/Notice';
import StatusBadge from '@/components/admin/StatusBadge';
import BannerSlide from '@/components/home/BannerSlide';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { BANNER_ERRORS, BANNER_LIMITS, BANNER_MAX, type BannerError } from '@/lib/banner-rules';
import { getAllBanners, type HomeBanner } from '@/lib/banners';
import { getPublicCourses } from '@/lib/supabase/queries';

export const metadata: Metadata = { title: '배너 관리 | 관리자' };

const SUCCESS: Record<string, string> = {
  created: '배너를 추가했어요. 아직 숨김이에요. 미리 보기를 확인하고 「공개」를 눌러 주세요.',
  updated: '수정했어요.',
  shown: '홈에 공개했어요.',
  hidden: '홈에서 숨겼어요.',
  reordered: '순서를 바꿨어요.',
  deleted: '삭제했어요.',
};

const FIELD = 'rounded-md border border-n-3 bg-n-0 px-2.5 text-[13px] text-n-9';
const LABEL = 'flex flex-col gap-1 text-[12.5px] text-n-7';
const SMALL = 'cursor-pointer rounded-pill border border-n-3 px-2.5 py-1 text-[11.5px] text-n-7 disabled:cursor-not-allowed disabled:opacity-40';

type Target = { href: string; label: string };

function Fields({ banner, targets }: { banner?: HomeBanner; targets: Target[] }) {
  // 닫힌 강좌처럼 목록에서 빠진 주소도 고칠 때 그대로 남긴다.
  const lost = banner && !targets.some((t) => t.href === banner.linkUrl);
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        <label className={LABEL}>
          제목 ({BANNER_LIMITS.title}자까지, 줄을 바꿔 두 줄로 쓸 수 있어요)
          <textarea name="title" required rows={2} maxLength={BANNER_LIMITS.title} defaultValue={banner?.title} className={`${FIELD} py-2`} />
        </label>
        <label className={LABEL}>
          설명 ({BANNER_LIMITS.body}자까지, 선택)
          <textarea name="body" rows={2} maxLength={BANNER_LIMITS.body} defaultValue={banner?.body ?? ''} className={`${FIELD} py-2`} />
        </label>
        <label className={LABEL}>
          버튼 글자 ({BANNER_LIMITS.linkLabel}자까지)
          <input name="linkLabel" required maxLength={BANNER_LIMITS.linkLabel} defaultValue={banner?.linkLabel ?? '자세히 보기'} className={`${FIELD} h-10`} />
        </label>
        <label className={LABEL}>
          버튼을 누르면 열리는 화면
          <select name="linkUrl" defaultValue={banner?.linkUrl ?? '/courses'} className={`${FIELD} h-10`}>
            {lost && <option value={banner.linkUrl}>지금 주소: {banner.linkUrl}</option>}
            {targets.map((t) => (
              <option key={t.href} value={t.href}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <BannerImageField hasImage={Boolean(banner?.imageUrl)} />
    </>
  );
}

export default async function AdminBannersPage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string }> }) {
  const { success, error } = await searchParams;
  const [banners, courses] = await Promise.all([getAllBanners(), getPublicCourses()]);
  const targets: Target[] = [
    { href: '/courses', label: '전체 강좌' },
    { href: '/selfcheck', label: '무료 자가진단' },
    { href: '/guide', label: '이용 안내' },
    ...courses.map((c) => ({ href: `/courses/${c.slug}`, label: `강좌: ${c.title}` })),
  ];

  return (
    <div className="flex max-w-[900px] flex-col gap-6">
      <div>
        <h1 className="text-[20px] font-semibold text-n-9">배너 관리</h1>
        <p className="mt-1 text-[12.5px] text-n-6">
          홈 맨 위에 나오는 배너예요. 최대 {BANNER_MAX}개까지 만들 수 있어요 ({banners.length}/{BANNER_MAX}). 공개한 배너가 없으면 기본 배너가 나와요.
        </p>
      </div>

      {success && Object.hasOwn(SUCCESS, success) && (
        <Notice tone="success" role="status">
          {SUCCESS[success]}
        </Notice>
      )}
      {error && Object.hasOwn(BANNER_ERRORS, error) && (
        <Notice tone="danger" role="alert">
          {BANNER_ERRORS[error as BannerError]}
        </Notice>
      )}

      {banners.map((b, i) => (
        <section key={b.id} aria-label={`배너 ${i + 1}`} className="flex flex-col gap-4 rounded-lg border border-n-3 bg-n-0 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[14px] font-semibold text-n-9">배너 {i + 1}</h2>
            <StatusBadge tone={b.isActive ? 'success' : 'neutral'}>{b.isActive ? '공개 중' : '숨김'}</StatusBadge>
            <div className="ml-auto flex gap-1.5">
              <form action={moveBanner.bind(null, b.id, -1)}>
                <button type="submit" disabled={i === 0} aria-label={`배너 ${i + 1} 앞으로`} className={SMALL}>
                  ▲
                </button>
              </form>
              <form action={moveBanner.bind(null, b.id, 1)}>
                <button type="submit" disabled={i === banners.length - 1} aria-label={`배너 ${i + 1} 뒤로`} className={SMALL}>
                  ▼
                </button>
              </form>
              <form action={setBannerActive.bind(null, b.id, !b.isActive)}>
                <button type="submit" className={SMALL}>
                  {b.isActive ? '숨기기' : '공개'}
                </button>
              </form>
              <ConfirmDialog
                triggerLabel="삭제"
                triggerClassName="rounded-pill border border-danger px-2.5 py-1 text-[11.5px] text-danger-strong"
                title="배너를 삭제할까요?"
                description="사진도 함께 지워지고 되돌릴 수 없어요. 잠시 내리려면 「숨기기」를 써 주세요."
                confirmLabel="삭제"
                tone="danger"
                action={deleteBanner.bind(null, b.id)}
              />
            </div>
          </div>
          {/* 미리 보기의 단추는 눌리지 않게 한다. */}
          <div inert>
            <BannerSlide banner={b} heading="p" />
          </div>
          <details>
            <summary className="cursor-pointer text-[13px] font-medium text-n-9">내용 고치기</summary>
            <BannerForm key={b.updatedAt} action={updateBanner.bind(null, b.id)} submitLabel="저장" className="mt-3 flex flex-col gap-3">
              <Fields banner={b} targets={targets} />
            </BannerForm>
          </details>
        </section>
      ))}

      {banners.length < BANNER_MAX && (
        <BannerForm key={banners.length} action={createBanner} submitLabel="추가" className="flex flex-col gap-3 rounded-lg border border-n-3 bg-n-1 p-4">
          <h2 className="text-[14px] font-semibold text-n-9">배너 추가</h2>
          <Fields targets={targets} />
        </BannerForm>
      )}
    </div>
  );
}
