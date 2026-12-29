import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound, redirect } from 'next/navigation';
import BankAccountList from '@/components/enrollment/BankAccountList';
import { ButtonLink } from '@/components/ui/Button';
import StatusBadge from '@/components/ui/StatusBadge';
import { getMyCourses } from '@/lib/db/courses';
import { createClient } from '@/lib/db/server';
import { formatKstDateTime } from '@/lib/kst';
import { getCourseBySlug, getMyEnrollmentForCourse } from '@/lib/supabase/queries';

export const metadata: Metadata = { title: '신청 완료 | 바라 평생교육원', robots: { index: false, follow: false } };

const NEXT_STEPS = ['수강료를 입금해요.', '운영자가 입금을 확인하고 승인해요.', '내 강의실에서 바로 강의를 들어요.'];

// 신청 직후 화면. 입금 대기 중인 본인에게만 보인다 — 승인·만료·반려 뒤에 다시 열면 강좌 상세가 지금 상태를 보여 준다.
export default async function ApplyDonePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const publicCourse = await getCourseBySlug(slug);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/sign-in?redirect=/courses/${slug}/apply/done`);

  // 신청한 뒤 강좌 공개가 끝나도 입금 안내는 보여야 한다
  const course = publicCourse ?? (await getMyCourses()).find((c) => c.slug === slug);
  if (!course) notFound();

  const enrollment = await getMyEnrollmentForCourse(user.id, course.id);
  if (enrollment?.status !== 'pending') redirect(publicCourse ? `/courses/${slug}` : '/my?tab=applications');

  return (
    <div className="bg-surface-subtle px-5 pb-12 pt-8 lg:pb-[104px] lg:pt-16">
      <div className="mx-auto flex max-w-[640px] flex-col gap-5 lg:gap-7">
        <div className="flex flex-col gap-2">
          <h1 className="text-title-m1 text-ink lg:text-title-1">신청했어요</h1>
          <p className="break-keep text-body-lg text-ink-body">입금을 확인하면 강의실을 열어 드려요.</p>
        </div>

        <section className="flex flex-col gap-3.5 rounded-panel border border-line bg-white px-[18px] py-[22px] lg:p-[30px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-title-4 text-ink lg:text-title-3">입금 안내</h2>
            <StatusBadge tone="caution">입금 대기 중</StatusBadge>
          </div>
          <dl className="flex flex-col gap-3">
            <Row label="강좌">{course.title}</Row>
            <Row label="입금할 금액">
              <span className="text-title-3">{course.fee.toLocaleString('ko-KR')}원</span>
            </Row>
            <Row label="입금 기한">{formatKstDateTime(enrollment.paymentDueAt)}까지</Row>
            <Row label="입금하는 사람">신청한 본인 이름</Row>
          </dl>
          <BankAccountList />
          <p className="break-keep text-small text-ink-muted">
            기한 안에 입금하지 않으면 신청이 자동으로 취소돼요. 다시 신청할 수 있어요.
          </p>
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className="text-title-4 text-ink">이제 이렇게 진행돼요</h2>
          <ol className="flex flex-col gap-2.5">
            {NEXT_STEPS.map((step, i) => (
              <li key={step} className="flex gap-3 text-body text-ink-body">
                <span aria-hidden="true" className="w-4 shrink-0 text-body-strong leading-[1.6] text-brand-700">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <ButtonLink href="/my?tab=applications">신청 내역 보기</ButtonLink>
          <ButtonLink href="/courses" variant="secondary">
            다른 강좌 보기
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="shrink-0 text-body text-ink-muted">{label}</dt>
      <dd className="break-keep text-right text-body-strong text-ink">{children}</dd>
    </div>
  );
}
