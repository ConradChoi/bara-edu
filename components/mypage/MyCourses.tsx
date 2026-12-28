import Link from 'next/link';
import { CARD } from '@/components/mypage/styles';
import { ButtonLink, FOCUS } from '@/components/ui/Button';
import { LogoMark } from '@/components/ui/Logo';
import ProgressBar from '@/components/ui/ProgressBar';
import StatusBadge from '@/components/ui/StatusBadge';
import { DIAGNOSIS_TIER_LABELS } from '@/data/diagnosis/config';
import { DELETE_RESULT_COPY } from '@/data/diagnosis/consent-copy';
import { formatDateOnlyDisplay, formatKstDateTime, toKstDateKey } from '@/lib/kst';
import type { LearningOverview, LearningTodo } from '@/lib/learning';
import type { MyDiagnosisResult } from '@/lib/supabase/diagnosis-queries';
import type { MyEnrollment } from '@/lib/supabase/queries';

const TODO_LABEL: Record<LearningTodo['kind'], string> = {
  assignment: '과제 내기',
  'assignment-again': '과제 다시 내기',
  online: '온라인 수업 참여',
};

type Item = { enrollment: MyEnrollment; overview: LearningOverview };

// 내 강의실 첫 메뉴: 이어 들을 강의 → 할 일·신청 상태 → 최근 자가진단 → 다 들은 강좌.
export default function MyCourses({
  enrollments,
  overviews,
  latestDiagnosis,
}: {
  enrollments: MyEnrollment[];
  overviews: Record<string, LearningOverview>;
  latestDiagnosis: MyDiagnosisResult | null;
}) {
  const approved: Item[] = enrollments
    .filter((e) => e.status === 'approved' && overviews[e.courseId])
    .map((e) => ({ enrollment: e, overview: overviews[e.courseId] }));
  const isDone = ({ overview }: Item) => overview.total > 0 && overview.completed === overview.total;
  const learning = approved.filter((i) => !isDone(i));
  const done = approved.filter(isDone);
  const pending = enrollments.filter((e) => e.status === 'pending');
  const todos = approved.flatMap(({ enrollment, overview }) => overview.todos.map((todo) => ({ todo, enrollment })));

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      <h2 className="sr-only">내 강좌</h2>
      {learning.length > 0
        ? learning.map((item) => <ContinueCard key={item.enrollment.id} {...item} />)
        : done.length === 0 && (
            <section className={`${CARD} flex flex-col items-start gap-4`}>
              <div className="flex flex-col gap-1">
                <h3 className="text-title-4 text-ink">듣고 있는 강좌가 없어요</h3>
                <p className="break-keep text-body text-ink-body">신청하고 입금이 확인되면 여기에서 바로 들을 수 있어요.</p>
              </div>
              <ButtonLink href="/courses">강좌 둘러보기</ButtonLink>
            </section>
          )}

      {(todos.length > 0 || pending.length > 0) && (
        <div className={`grid items-start gap-4 lg:gap-5 ${todos.length > 0 && pending.length > 0 ? 'md:grid-cols-2' : ''}`}>
          {todos.length > 0 && (
            <section className={CARD}>
              <h3 className="text-title-4 text-ink">할 일</h3>
              <ul className="mt-2 divide-y divide-line">
                {todos.map(({ todo, enrollment }) => (
                  <li key={todo.kind + todo.lessonId}>
                    <Link
                      href={`/learn/${enrollment.courseId}/${todo.lessonId}`}
                      className={`group flex flex-col gap-0.5 rounded-tag py-3.5 ${FOCUS}`}
                    >
                      <span className="text-body-strong text-ink group-hover:text-brand-700 group-hover:underline">{TODO_LABEL[todo.kind]}</span>
                      <span className="break-keep text-small text-ink-muted">
                        {approved.length > 1 && `${enrollment.courseTitle} · `}
                        {todo.lessonNo}강 {todo.lessonTitle}
                      </span>
                      {todo.scheduledAt && <span className="text-small text-ink-body">{formatKstDateTime(todo.scheduledAt)}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {pending.length > 0 && (
            <section className={CARD}>
              <h3 className="text-title-4 text-ink">신청 상태</h3>
              <ul className="mt-2 divide-y divide-line">
                {pending.map((e) => (
                  <li key={e.id} className="flex flex-col items-start gap-2 py-3.5 last:pb-0">
                    <StatusBadge tone="caution">입금 대기 중</StatusBadge>
                    <p className="break-keep text-body-strong text-ink">{e.courseTitle}</p>
                    <p className="break-keep text-body text-ink-body">
                      {e.fee.toLocaleString('ko-KR')}원 · {formatKstDateTime(e.paymentDueAt)}까지 입금해 주세요.
                    </p>
                    {/* 모집이 닫힌 강좌는 주소를 읽지 못한다. */}
                    {e.courseSlug && (
                      <ButtonLink href={`/courses/${e.courseSlug}/apply/done`} variant="secondary" size="md">
                        입금 안내 보기
                      </ButtonLink>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <section className={`${CARD} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-title-4 text-ink">최근 자가진단</h3>
          {latestDiagnosis ? (
            <>
              <p className="break-keep text-body-strong text-ink">{DIAGNOSIS_TIER_LABELS[latestDiagnosis.recommendedTier]}</p>
              <p className="text-small text-ink-muted">{formatDateOnlyDisplay(toKstDateKey(latestDiagnosis.createdAt))}에 진단했어요</p>
            </>
          ) : (
            <p className="break-keep text-body text-ink-body">{DELETE_RESULT_COPY.empty}</p>
          )}
        </div>
        <div className="shrink-0">
          {latestDiagnosis ? (
            <ButtonLink href={`/selfcheck/result/${latestDiagnosis.accessToken}`} variant="secondary" size="md">
              결과 보기
            </ButtonLink>
          ) : (
            <ButtonLink href="/selfcheck" variant="secondary" size="md">
              진단 시작하기
            </ButtonLink>
          )}
        </div>
      </section>

      {done.length > 0 && (
        <section className={CARD}>
          <h3 className="text-title-4 text-ink">다 들은 강좌</h3>
          <ul className="mt-2 divide-y divide-line">
            {done.map(({ enrollment: e }) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 last:pb-0">
                <p className="min-w-0 break-keep text-body-strong text-ink">{e.courseTitle}</p>
                <ButtonLink href={`/learn/${e.courseId}`} variant="secondary" size="md" aria-label={`${e.courseTitle} 다시 보기`}>
                  다시 보기
                </ButtonLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function ContinueCard({ enrollment, overview }: Item) {
  const { total, completed, next } = overview;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <section className="flex flex-col overflow-hidden rounded-panel border border-line bg-white md:flex-row md:gap-7 md:p-7">
      {/* 강좌 사진 등록 기능이 생기기 전까지 로고 무늬를 둔다. */}
      <div aria-hidden="true" className="relative h-[120px] shrink-0 overflow-hidden bg-brand-100 md:h-auto md:min-h-[190px] md:w-[240px] md:rounded-card xl:w-[300px]">
        <LogoMark className="absolute -bottom-8 -right-6 h-[170px] w-[170px] overflow-visible text-brand-700 opacity-15" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-5 md:justify-center md:p-0">
        <div className="flex flex-col gap-1">
          <p className="break-keep text-body text-ink-muted">{enrollment.courseTitle}</p>
          <h3 className="break-keep text-title-4 text-ink lg:text-title-3">
            {next ? `${next.no}강 ${next.title}` : '강의를 준비하고 있어요'}
          </h3>
        </div>
        {next && (
          <>
            <div className="flex max-w-[460px] flex-col gap-2">
              <p className="text-body-strong text-ink-body">
                {total}강 중 {completed}강을 마쳤어요 ({percent}%)
              </p>
              <ProgressBar value={percent} />
            </div>
            <div className="mt-1 flex flex-col md:flex-row">
              <ButtonLink href={`/learn/${enrollment.courseId}/${next.id}`} aria-label={`${enrollment.courseTitle} ${completed > 0 ? '이어서 듣기' : '강의 듣기'}`}>
                {completed > 0 ? '이어서 듣기' : '강의 듣기'}
              </ButtonLink>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
