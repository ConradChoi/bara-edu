import Link from 'next/link';
import { CARD } from '@/components/mypage/styles';
import { ButtonLink, FOCUS } from '@/components/ui/Button';
import StatusBadge, { type StatusTone } from '@/components/ui/StatusBadge';
import { formatDateOnlyDisplay, formatKstDateTime, toKstDateKey } from '@/lib/kst';
import type { MyEnrollment } from '@/lib/supabase/queries';
import type { EnrollmentStatus } from '@/lib/types';

const STATUS: Record<EnrollmentStatus, { tone: StatusTone; label: string }> = {
  pending: { tone: 'caution', label: '입금 대기 중' },
  approved: { tone: 'positive', label: '승인 완료' },
  rejected: { tone: 'negative', label: '반려' },
  expired: { tone: 'neutral', label: '기한 지남' },
};

const ACTION: Record<EnrollmentStatus, (e: MyEnrollment) => { label: string; href: string }> = {
  pending: (e) => ({ label: '입금 안내 보기', href: `/courses/${e.courseSlug}/apply/done` }),
  approved: (e) => ({ label: '강의실 입장', href: `/learn/${e.courseId}` }),
  rejected: (e) => ({ label: '강좌 보기', href: `/courses/${e.courseSlug}` }),
  expired: (e) => ({ label: '강좌 보기', href: `/courses/${e.courseSlug}` }),
};

export default function ApplicationList({ enrollments }: { enrollments: MyEnrollment[] }) {
  return (
    <section className={CARD}>
      <h2 className="text-title-3 text-ink">신청 내역</h2>
      {enrollments.length === 0 ? (
        <div className="mt-3 flex flex-col items-start gap-4">
          <p className="text-body text-ink-body">신청한 강좌가 없어요</p>
          <ButtonLink href="/courses">강좌 둘러보기</ButtonLink>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {enrollments.map((e) => {
            const status = STATUS[e.status];
            const action = ACTION[e.status](e);
            return (
              <li key={e.id} className="flex flex-col gap-3 py-5 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-col items-start gap-1.5">
                  <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                  <p className="break-keep text-title-4 text-ink">
                    {e.coursePublic ? (
                      <Link href={`/courses/${e.courseSlug}`} className={`inline-flex min-h-11 items-center rounded-tag hover:text-brand-700 hover:underline ${FOCUS}`}>
                        {e.courseTitle}
                      </Link>
                    ) : (
                      e.courseTitle
                    )}
                  </p>
                  <p className="text-body text-ink-muted">
                    {e.fee.toLocaleString('ko-KR')}원 · {formatDateOnlyDisplay(toKstDateKey(e.createdAt))} 신청
                  </p>
                  {e.status === 'pending' && (
                    <p className="break-keep text-body text-ink-body">{formatKstDateTime(e.paymentDueAt)}까지 입금해 주세요.</p>
                  )}
                  {e.status === 'expired' && <p className="break-keep text-body text-ink-body">입금 기한이 지나 신청이 취소됐어요.</p>}
                  {e.status === 'rejected' && e.rejectionReason && (
                    <p className="break-keep text-body text-negative-strong">사유: {e.rejectionReason}</p>
                  )}
                </div>
                {/* 공개가 끝난 강좌는 상세 화면이 열리지 않는다. 입금 안내와 강의실은 열린다. */}
                {(e.coursePublic || e.status === 'approved' || (e.status === 'pending' && e.courseSlug)) && (
                  <div className="shrink-0">
                    <ButtonLink href={action.href} variant="secondary" size="md" aria-label={`${e.courseTitle} ${action.label}`}>
                      {action.label}
                    </ButtonLink>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
