import type { Metadata } from 'next';
import { issueCertificate, manualIssueCertificate, reissueCertificate, resetExamAttempts } from '@/app/actions/admin-certificates';
import StatusBadge from '@/components/admin/StatusBadge';
import AdminTable from '@/components/admin/AdminTable';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import {
  getAdminCourses,
  getAdminMembers,
  getCertificateEligibleLearners,
  getCertificatePendingLearners,
  getCourseExamSubmissionHistory,
  getIssuedCertificates,
  logAdminListView,
} from '@/lib/supabase/admin-queries';

export const metadata: Metadata = { title: '수료 관리 | 관리자' };

const SUCCESS_MESSAGE: Record<string, string> = {
  issued: '수료증을 발급했어요.',
  reissued: '재발급 처리했어요 (발급일이 갱신돼요).',
  examReset: '응시 횟수를 리셋했어요.',
};
const ERROR_MESSAGE: Record<string, string> = {
  'already-issued': '이미 발급된 수료증이에요.',
  'note-required': '사유를 입력해 주세요.',
  failed: '처리 중 문제가 발생했어요.',
};

const EXAM_STATE_LABEL: Record<string, string> = {
  not_attempted: '미응시',
  failed: '불합격',
  exhausted: '횟수소진',
  passed: '합격',
};
const EXAM_STATE_TONE: Record<string, 'neutral' | 'warning' | 'danger' | 'success'> = {
  not_attempted: 'neutral',
  failed: 'warning',
  exhausted: 'danger',
  passed: 'success',
};

export default async function AdminCertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const { success, error } = await searchParams;
  const [eligible, pending, examSubmissions, issued, members, courses] = await Promise.all([
    getCertificateEligibleLearners(),
    getCertificatePendingLearners(),
    getCourseExamSubmissionHistory(),
    getIssuedCertificates(),
    getAdminMembers({ status: 'active' }),
    getAdminCourses(),
  ]);
  // 발급 대상·응시 이력·발급 목록과 직접 발급 선택 칸(전체 회원 이름·이메일)이 한 화면에 보인다
  await logAdminListView(
    '수료 관리(발급 대상·시험 응시 이력·수료증)',
    [...eligible, ...pending, ...examSubmissions, ...issued].map((r) => r.userId).concat(members.map((m) => m.id)),
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[20px] font-semibold text-n-9">수료 관리</h1>

      {success && SUCCESS_MESSAGE[success] && (
        <div className="rounded-md border border-success bg-success/10 px-3.5 py-3 text-[13px] font-medium text-success-strong">
          {SUCCESS_MESSAGE[success]}
        </div>
      )}
      {error && ERROR_MESSAGE[error] && (
        <div className="rounded-md border border-danger bg-danger/10 px-3.5 py-3 text-[13px] font-medium text-danger-strong">
          {ERROR_MESSAGE[error]}
        </div>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-[15px] font-semibold text-n-9">수료 조건 충족자</h2>
        <p className="text-[12px] text-n-6">
          진도 100% + 과제(있는 경우) 승인 완료 기준. 강의실(module-lms-5) 도입 전까지는 비어있는 게 정상이에요.
        </p>
        {eligible.length === 0 ? (
          <p className="text-[13px] text-n-6">대상자가 없어요.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {eligible.map((e) => (
              <li
                key={`${e.userId}-${e.courseId}`}
                className="flex items-center justify-between rounded-lg border border-n-3 p-3 text-[13px]"
              >
                <span>
                  <span className="font-medium text-n-9">{e.userName}</span> · {e.courseTitle}
                </span>
                <ConfirmDialog
                  triggerLabel="발급"
                  title="수료증을 발급할까요?"
                  description={`${e.userName}님에게 "${e.courseTitle}" 수료증을 발급합니다.`}
                  confirmLabel="발급"
                  action={issueCertificate.bind(null, e.userId, e.courseId)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-[15px] font-semibold text-n-9">수료 보류 학습자</h2>
        <p className="text-[12px] text-n-6">진도·과제·자격시험 중 무엇이 부족해 아직 수료증을 받지 못했는지 보여줘요.</p>
        {pending.length === 0 ? (
          <p className="text-[13px] text-n-6">대상자가 없어요.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {pending.map((p) => (
              <li key={`${p.userId}-${p.courseId}`} className="rounded-lg border border-n-3 p-3 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="font-medium text-n-9">{p.userName}</span> · {p.courseTitle}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge tone={p.completedLessons === p.totalLessons ? 'success' : 'warning'}>
                      진도 {p.completedLessons}/{p.totalLessons}
                    </StatusBadge>
                    {p.pendingAssignmentCount > 0 && <StatusBadge tone="warning">과제 승인대기 {p.pendingAssignmentCount}건</StatusBadge>}
                    {p.requiresExam && <StatusBadge tone={EXAM_STATE_TONE[p.examState]}>{EXAM_STATE_LABEL[p.examState]}</StatusBadge>}
                  </div>
                </div>
                {p.requiresExam && p.examState === 'exhausted' && (
                  <ConfirmDialog
                    triggerLabel="응시 횟수 리셋"
                    triggerClassName="mt-2 rounded-pill border border-n-3 px-2.5 py-1 text-[11.5px] text-n-7"
                    title="재응시 기회를 추가할까요?"
                    description="학습자가 다시 응시할 수 있게 돼요. 기존 응시 기록은 삭제되지 않고 그대로 남아요."
                    confirmLabel="리셋"
                    action={resetExamAttempts.bind(null, p.userId, p.courseId)}
                    reasonField={{ name: 'reason', label: '리셋 사유 (필수)', placeholder: '예: 시스템 오류로 인한 재응시 요청' }}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-[15px] font-semibold text-n-9">시험 응시 현황</h2>
        {examSubmissions.length === 0 ? (
          <p className="text-[13px] text-n-6">아직 응시 기록이 없어요.</p>
        ) : (
          <AdminTable>
            <thead>
              <tr>
                <th>회원</th>
                <th>강좌</th>
                <th>점수</th>
                <th>합격여부</th>
                <th>응시일시</th>
              </tr>
            </thead>
            <tbody>
              {examSubmissions.map((s, i) => (
                <tr key={`${s.userId}-${s.courseId}-${s.attemptNo}-${i}`}>
                  <td>{s.userName}</td>
                  <td>{s.courseTitle}</td>
                  <td>{s.score}점</td>
                  <td>
                    <StatusBadge tone={s.passed ? 'success' : 'warning'}>{s.passed ? '합격' : '불합격'}</StatusBadge>
                  </td>
                  <td>{new Date(s.submittedAt).toLocaleString('ko-KR')}</td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-[15px] font-semibold text-n-9">발급 이력</h2>
        {issued.length === 0 ? (
          <p className="text-[13px] text-n-6">발급된 수료증이 없어요.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {issued.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-lg border border-n-3 p-3 text-[13px]">
                <div className="flex flex-col">
                  <span>
                    <span className="font-medium text-n-9">{c.userName}</span> · {c.courseTitle}
                  </span>
                  <span className="text-[11.5px] text-n-6">
                    {new Date(c.issuedAt).toLocaleDateString('ko-KR')}
                    {c.isManualOverride && ' · 수동 처리'}
                    {c.note && ` (${c.note})`}
                  </span>
                </div>
                <ConfirmDialog
                  triggerLabel="재발급"
                  title="재발급할까요?"
                  description="발급일이 오늘로 갱신돼요. 실제 파일을 다시 만드는 기능은 아직 없어요."
                  confirmLabel="재발급"
                  action={reissueCertificate.bind(null, c.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-[15px] font-semibold text-n-9">수동 수료 처리</h2>
        <p className="text-[12px] text-n-6">오프라인 보강 등 예외 사유로 수료 조건과 무관하게 수료증을 발급합니다.</p>
        <form action={manualIssueCertificate} className="flex flex-col gap-2 rounded-lg border border-n-3 bg-n-1 p-3">
          <div className="grid grid-cols-2 gap-2">
            <select name="userId" required className="h-10 rounded-md border border-n-3 bg-n-0 px-2.5 text-[13px]">
              <option value="">회원 선택</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.email})
                </option>
              ))}
            </select>
            <select name="courseId" required className="h-10 rounded-md border border-n-3 bg-n-0 px-2.5 text-[13px]">
              <option value="">강좌 선택</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <textarea
            name="note"
            required
            placeholder="사유를 입력해 주세요 (예: 오프라인 보강 인정)"
            className="min-h-[64px] rounded-md border border-n-3 bg-n-0 p-2.5 text-[13px]"
          />
          <button type="submit" className="h-10 self-start rounded-pill bg-pink-deep px-4 text-[13px] font-semibold text-white">
            수동 발급
          </button>
        </form>
      </section>
    </div>
  );
}
