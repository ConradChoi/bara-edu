import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { applyToCourse } from '@/app/actions/enrollment';
import ApplySubmit from '@/components/enrollment/ApplySubmit';
import PhotoField from '@/components/enrollment/PhotoField';
import { FOCUS } from '@/components/ui/Button';
import ChoiceField from '@/components/ui/ChoiceField';
import ConsentNotice from '@/components/ui/ConsentNotice';
import TextField from '@/components/ui/TextField';
import { PHOTO_MESSAGES } from '@/lib/photo-rules';
import { hasRefundPolicy } from '@/lib/refund-policy';
import { getRecruitState } from '@/lib/recruit';
import {
  getActiveCategoryTree,
  getApprovedSeatsTaken,
  getCourseBySlug,
  getLessonCounts,
  getMyContactInfo,
  getMyEnrollmentForCourse,
} from '@/lib/supabase/queries';
import { createClient } from '@/lib/db/server';
import { applyConsent, applyNoticeVersion } from '@/data/consent-copy';
import { siteConfig } from '@/data/site-config';

export const metadata: Metadata = { title: '수강 신청 | 바라 평생교육원' };

const ERROR_MESSAGE: Record<string, string> = {
  'agree-required': '약관 두 가지에 모두 동의해야 신청할 수 있어요',
  'notice-changed': '동의 안내가 바뀌었어요. 아래 내용을 다시 확인하고 신청해 주세요.',
  conflict: '처리 중 문제가 발생했어요. 신청 현황을 확인한 뒤 다시 시도해 주세요.',
  'address-required': '주소를 입력해 주세요',
  'photo-required': '자격증용 사진을 골라 주세요',
  'photo-invalid': PHOTO_MESSAGES['photo-invalid'],
  'photo-failed': `사진을 저장하는 곳에 문제가 생겨 올리지 못했어요. 잠시 후 다시 시도해 주세요. 계속되면 전화로 문의해 주세요. ${siteConfig.phone}`,
  'photo-too-large': PHOTO_MESSAGES['photo-too-large'],
};

export default async function ApplyConfirmPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { slug } = await params;
  const { error: rawError } = await searchParams;
  const error = typeof rawError === 'string' ? rawError : undefined;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?redirect=/courses/${slug}/apply`);

  const [seatsTaken, myEnrollment, contactInfo, categories, lessonCounts, refundPolicy] = await Promise.all([
    getApprovedSeatsTaken([course.id]),
    getMyEnrollmentForCourse(user.id, course.id),
    getMyContactInfo(user.id),
    getActiveCategoryTree(),
    getLessonCounts([course.id]),
    hasRefundPolicy(),
  ]);
  const isFull = (seatsTaken[course.id] ?? 0) >= course.seats;
  const isActive = myEnrollment?.status === 'approved' || myEnrollment?.status === 'pending';

  // 모집 중이 아니거나 이미 신청/수강 중이면 상세 화면(마감 배지, 입금 안내 등)으로 돌려보낸다.
  if (getRecruitState(course, isFull) !== 'recruiting' || isActive) redirect(`/courses/${slug}`);

  // 그림 자리에는 강좌 카드처럼 최상위 분야 이름을 넣는다.
  const own = categories.find((c) => c.id === course.categoryId);
  const category = categories.find((c) => c.id === own?.parentId) ?? own;
  const facts = [
    lessonCounts[course.id] ? `${lessonCounts[course.id]}강` : null,
    course.totalHours != null ? `${course.totalHours}시간` : null,
  ].filter(Boolean);
  const message = error && Object.hasOwn(ERROR_MESSAGE, error) ? ERROR_MESSAGE[error] : null;

  return (
    <form
      action={applyToCourse.bind(null, course.id, slug)}
      className="bg-surface-subtle"
    >
      <div className="mx-auto flex max-w-[1248px] flex-col gap-5 px-5 pb-8 pt-6 lg:gap-7 lg:px-6 lg:pb-24 lg:pt-10">
        <h1 className="text-title-m1 text-ink lg:text-title-1">수강 신청</h1>
        {message && (
          <p role="alert" className="rounded-control bg-negative-soft px-4 py-3 text-body text-ink break-keep">
            {message}
          </p>
        )}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-10">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <Card title="신청할 강좌">
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-[72px] w-24 shrink-0 items-end overflow-hidden rounded-control bg-brand-100 p-2 text-small-strong text-brand-700 lg:h-[92px] lg:w-[140px] lg:p-3"
                >
                  <span className="line-clamp-2 break-keep">{category?.name}</span>
                </span>
                <div className="min-w-0">
                  <p className="break-keep text-title-4 text-ink">{course.title}</p>
                  {facts.length > 0 && <p className="text-body text-ink-muted">{facts.join(' · ')}</p>}
                </div>
              </div>
            </Card>

            {course.requiresCertificateInfo && (
              <Card title="자격증 발급 정보">
                <p className="break-keep text-body text-ink-body">이 강좌의 수료증·자격증 발급에 필요해요. 한 번 적으면 다음 신청에도 쓸 수 있어요.</p>
                <TextField
                  id="address"
                  name="address"
                  label="주소"
                  placeholder="예: 경기도 광명시 오리로 362"
                  autoComplete="street-address"
                  required
                  defaultValue={contactInfo.address ?? ''}
                  error={error === 'address-required' ? ERROR_MESSAGE[error] : undefined}
                />
                <PhotoField hasPhoto={contactInfo.hasPhoto} serverError={error?.startsWith('photo-') && message ? message : undefined} />
              </Card>
            )}

            <Card title="결제 방법">
              <div className="rounded-control border-2 border-brand-700 px-4 py-3.5">
                <p className="text-body-strong text-ink">무통장입금</p>
                <p className="mt-1 break-keep text-small text-ink-muted">신청한 뒤 안내하는 계좌로 3일 안에 입금해요.</p>
              </div>
            </Card>

            <Card title="약관 동의">
              <div className="flex flex-col">
                <ChoiceField type="checkbox" name="agreeTerms" required>
                  <LegalLink slug="terms">이용약관</LegalLink>
                  {refundPolicy && (
                    <>
                      과 <LegalLink slug="refund-policy">환불정책</LegalLink>
                    </>
                  )}
                  에 동의해요 (필수)
                </ChoiceField>
                <ChoiceField type="checkbox" name="agreePrivacy" aria-describedby="privacy-consent" required>
                  <LegalLink slug="privacy">개인정보 수집·이용</LegalLink>에 동의해요 (필수)
                </ChoiceField>
                <input type="hidden" name="noticeVersion" value={applyNoticeVersion(course.requiresCertificateInfo)} />
                <ConsentNotice id="privacy-consent" items={applyConsent(course.requiresCertificateInfo)} />
              </div>
            </Card>
          </div>

          <aside aria-label="신청 요약" className="lg:sticky lg:top-6 lg:w-[380px] lg:shrink-0">
            <Card title="신청 요약">
              <dl className="flex flex-col gap-3">
                <SummaryRow label="강좌">{course.title}</SummaryRow>
                <SummaryRow label="결제 방법">무통장입금</SummaryRow>
                <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-line pt-3.5">
                  <dt className="text-body-strong text-ink">입금할 금액</dt>
                  <dd className="text-price text-brand-700">{course.fee.toLocaleString('ko-KR')}원</dd>
                </div>
              </dl>
              <div className="hidden lg:block">
                <ApplySubmit />
              </div>
              <p className="text-small text-ink-muted">신청해도 바로 결제되지 않아요.</p>
            </Card>
          </aside>
        </div>
      </div>

      <div data-bottom-bar className="sticky bottom-0 z-10 border-t border-line bg-white px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <ApplySubmit />
      </div>
    </form>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3.5 rounded-panel border border-line bg-white px-[18px] py-5 lg:p-7">
      <h2 className="text-title-4 text-ink lg:text-title-3">{title}</h2>
      {children}
    </section>
  );
}

function SummaryRow({ label, children }: { label: string; children: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="shrink-0 text-body text-ink-muted">{label}</dt>
      <dd className="break-keep text-right text-body-strong text-ink">{children}</dd>
    </div>
  );
}

function LegalLink({ slug, children }: { slug: string; children: string }) {
  return (
    <Link href={`/legal/${slug}`} target="_blank" className={`rounded-tag text-brand-700 underline underline-offset-4 ${FOCUS}`}>
      {children}
    </Link>
  );
}
