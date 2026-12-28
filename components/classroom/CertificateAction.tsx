import Link from 'next/link';
import { issueCertificateSelf } from '@/app/actions/classroom';
import { ButtonLink, FOCUS } from '@/components/ui/Button';
import SubmitButton from '@/components/ui/SubmitButton';
import type { CertificateEligibility } from '@/lib/supabase/classroom-queries';

// 진도 100% + 과제 전건 승인(Q7)일 때만 발급 가능. 실제 게이트는 issue_certificate_self()
// RPC가 서버에서 재검증하며, 여기서는 버튼과 "남은 항목" 안내만 담당한다.
export default function CertificateAction({
  courseId,
  lessonId,
  eligibility: e,
}: {
  courseId: string;
  lessonId: string;
  eligibility: CertificateEligibility;
}) {
  if (e.alreadyIssued) {
    return (
      <div className="flex flex-col sm:flex-row">
        <ButtonLink href="/my?tab=certificates" variant="secondary">
          수료증 확인하기
        </ButtonLink>
      </div>
    );
  }

  if (!e.eligible) {
    return (
      <div className="flex flex-col gap-1.5 break-keep text-body text-ink-body">
        <p>아래 항목을 모두 마치면 수료증을 발급받을 수 있어요.</p>
        <ul className="list-disc pl-5">
          {e.completedLessons < e.totalLessons && (
            <li>
              강의 {e.totalLessons}강 중 {e.completedLessons}강 완료
            </li>
          )}
          {e.pendingAssignmentLessonTitles.length > 0 && <li>승인이 필요한 과제: {e.pendingAssignmentLessonTitles.join(', ')}</li>}
          {e.examRequired && !e.examPassed && (
            <li>
              자격시험 합격{' '}
              <Link href={`/learn/${courseId}/exam`} className={`inline-flex min-h-11 items-center rounded-tag text-brand-700 underline underline-offset-4 ${FOCUS}`}>
                시험 보기
              </Link>
            </li>
          )}
        </ul>
      </div>
    );
  }

  return (
    <form action={issueCertificateSelf.bind(null, courseId, lessonId)}>
      <SubmitButton pendingLabel="발급하는 중이에요">수료증 발급받기</SubmitButton>
    </form>
  );
}
