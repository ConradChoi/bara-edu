import PaymentGuide from '@/components/enrollment/PaymentGuide';
import { buttonClass, ButtonLink } from '@/components/ui/Button';
import StatusBadge, { type StatusTone } from '@/components/ui/StatusBadge';
import { phoneHref } from '@/data/site-config';
import { RECRUIT_LABEL, RECRUIT_TONE, type RecruitState } from '@/lib/recruit';
import type { Course, EnrollmentStatus } from '@/lib/types';

// 상황별 신청 안내와 버튼. 규칙: docs/02-design/features/bara-edu-lms.renewal-2-courses.md 「신청 카드」
export type ApplyActionInfo = { label: string; href: string; variant: 'primary' | 'secondary' };
export type ApplyView = {
  badge: { tone: StatusTone; label: string };
  message: string | null;
  action: ApplyActionInfo | null;
  paymentDueAt: string | null; // 입금 대기 중일 때만
};

const CALL: ApplyActionInfo = { label: '전화로 일정 물어보기', href: phoneHref, variant: 'primary' };
const OTHERS: ApplyActionInfo = { label: '다른 강좌 보기', href: '/courses', variant: 'secondary' };

export function getApplyView({
  course,
  state,
  enrollment,
  isLoggedIn,
}: {
  course: Pick<Course, 'id' | 'slug' | 'nextRecruitNote'>;
  state: RecruitState;
  enrollment: { status: EnrollmentStatus; paymentDueAt: string } | null;
  isLoggedIn: boolean;
}): ApplyView {
  if (enrollment?.status === 'approved') {
    return {
      badge: { tone: 'positive', label: '승인 완료' },
      message: '승인된 강좌예요. 바로 강의를 들을 수 있어요.',
      action: { label: '강의실 입장', href: `/learn/${course.id}`, variant: 'primary' },
      paymentDueAt: null,
    };
  }
  if (enrollment?.status === 'pending') {
    return { badge: { tone: 'caution', label: '입금 대기 중' }, message: null, action: null, paymentDueAt: enrollment.paymentDueAt };
  }

  const badge = { tone: RECRUIT_TONE[state], label: RECRUIT_LABEL[state] };
  const next = course.nextRecruitNote ? `다음 모집: ${course.nextRecruitNote}` : null;
  switch (state) {
    case 'preparing-next':
      return { badge, message: next ?? '다음 기수 일정이 정해지면 이곳에 알려 드려요.', action: CALL, paymentDueAt: null };
    case 'preparing-first':
      return { badge, message: next ?? '개강을 준비하고 있어요.', action: CALL, paymentDueAt: null };
    case 'closed':
      return { badge, message: ['이번 기수 신청이 끝났어요.', next].filter(Boolean).join('\n'), action: OTHERS, paymentDueAt: null };
    case 'full':
      return { badge, message: ['정원이 모두 찼어요.', next].filter(Boolean).join('\n'), action: OTHERS, paymentDueAt: null };
    case 'recruiting':
      return {
        badge,
        message:
          enrollment?.status === 'rejected'
            ? '반려된 신청이에요. 다시 신청할 수 있어요.'
            : enrollment?.status === 'expired'
              ? '입금 기한이 지났어요. 다시 신청할 수 있어요.'
              : '신청하면 3일 안에 입금해 주세요.',
        action: isLoggedIn
          ? { label: '수강 신청하기', href: `/courses/${course.slug}/apply`, variant: 'primary' }
          : { label: '로그인하고 신청하기', href: `/sign-in?redirect=/courses/${course.slug}`, variant: 'primary' },
        paymentDueAt: null,
      };
  }
}

export function ApplyAction({ action }: { action: ApplyActionInfo }) {
  if (action.href.startsWith('tel:')) {
    return (
      <a href={action.href} className={buttonClass({ variant: action.variant, full: true })}>
        {action.label}
      </a>
    );
  }
  return (
    <ButtonLink href={action.href} variant={action.variant} full>
      {action.label}
    </ButtonLink>
  );
}

// 버튼은 PC에서만 카드 안에 둔다. 모바일은 화면 아래 버튼 줄이 대신한다(강좌 상세 page).
export default function ApplyCard({ view, fee }: { view: ApplyView; fee: number }) {
  return (
    <div className="flex flex-col items-start gap-3.5 rounded-panel border border-line bg-white p-[26px]">
      <StatusBadge tone={view.badge.tone}>{view.badge.label}</StatusBadge>
      <p className="text-small text-ink-muted">
        수강료
        <strong className="block text-price text-ink">{fee.toLocaleString('ko-KR')}원</strong>
      </p>
      {view.message && <p className="whitespace-pre-line break-keep text-body text-ink-body">{view.message}</p>}
      {view.paymentDueAt && <PaymentGuide paymentDueAt={view.paymentDueAt} />}
      {view.action && (
        <div className="hidden w-full lg:block">
          <ApplyAction action={view.action} />
        </div>
      )}
    </div>
  );
}
