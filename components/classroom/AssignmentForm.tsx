import { submitAssignment } from '@/app/actions/classroom';
import AssignmentContent from '@/components/classroom/AssignmentContent';
import StatusBadge, { type StatusTone } from '@/components/ui/StatusBadge';
import SubmitButton from '@/components/ui/SubmitButton';
import { formatKstDateTime } from '@/lib/kst';
import type { AssignmentSubmissionStatus } from '@/lib/types';

const STATUS: Record<AssignmentSubmissionStatus, { label: string; tone: StatusTone }> = {
  submitted: { label: '검토 중', tone: 'neutral' },
  approved: { label: '승인 완료', tone: 'positive' },
  rejected: { label: '반려', tone: 'negative' },
};

type LatestSubmission = {
  status: AssignmentSubmissionStatus;
  content: string;
  isLate: boolean;
  submittedAt: string;
  reviewNote: string | null;
} | null;

// F-LRN-5: 텍스트/링크 제출. 기한 초과해도 제출 가능(Q6, 감점 없음). 재제출은 새 시도로
// 처리되므로(UPDATE 권한 없음), 반려 후에도 같은 폼으로 다시 제출하면 된다.
export default function AssignmentForm({
  lessonId,
  courseId,
  dueAt,
  latest,
}: {
  lessonId: string;
  courseId: string;
  dueAt: string | null;
  latest: LatestSubmission;
}) {
  return (
    <div className="flex flex-col gap-4">
      {dueAt && latest?.status !== 'approved' && <p className="text-body text-ink-body">{formatKstDateTime(dueAt)}까지 내 주세요.</p>}
      {latest && (
        <div className="flex flex-col gap-2 rounded-panel border border-line bg-white p-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={STATUS[latest.status].tone}>{STATUS[latest.status].label}</StatusBadge>
            {latest.isLate && <StatusBadge tone="neutral">기한 지남</StatusBadge>}
            <span className="text-small text-ink-muted">{formatKstDateTime(latest.submittedAt)}에 냈어요</span>
          </div>
          <p className="whitespace-pre-wrap break-words text-body text-ink">{latest.content}</p>
          {latest.status === 'rejected' && latest.reviewNote && (
            <p className="break-keep text-body text-negative-strong">반려 사유: {latest.reviewNote}</p>
          )}
        </div>
      )}
      {latest?.status !== 'approved' && (
        <form action={submitAssignment.bind(null, lessonId, courseId)} className="flex flex-col gap-3">
          <label htmlFor="assignment-content" className="text-body-strong text-ink">
            {latest ? '다시 낼 내용' : '과제 내용'}
          </label>
          <AssignmentContent key={latest?.submittedAt ?? 'first'} />
          <SubmitButton pendingLabel="보내는 중이에요">{latest ? '과제 다시 내기' : '과제 내기'}</SubmitButton>
        </form>
      )}
    </div>
  );
}
