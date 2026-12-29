import type { Metadata } from 'next';
import PendingClaimNotice from '@/components/auth/PendingClaimNotice';
import ApplicationList from '@/components/mypage/ApplicationList';
import CertificateList from '@/components/mypage/CertificateList';
import DiagnosisList from '@/components/mypage/DiagnosisList';
import MyCourses from '@/components/mypage/MyCourses';
import MyMenu, { resolveMyTab } from '@/components/mypage/MyMenu';
import ProfileSection from '@/components/mypage/ProfileSection';
import Notice from '@/components/ui/Notice';
import { createClient } from '@/lib/db/server';
import { PHOTO_MESSAGES } from '@/lib/photo-rules';
import { getLearningOverview, getMyCertificatesWithCourse } from '@/lib/supabase/classroom-queries';
import { getMyDiagnosisResults } from '@/lib/supabase/diagnosis-queries';
import { getMyEnrollments } from '@/lib/supabase/queries';

export const metadata: Metadata = { title: '내 강의실 | 바라 평생교육원' };

const SETTINGS_SUCCESS_MESSAGE: Record<string, string> = {
  password: '비밀번호를 바꿨어요.',
  contact: '주소와 사진을 저장했어요.',
  'contact-deleted': '저장된 주소와 사진을 지웠어요.',
};

const SETTINGS_ERROR_MESSAGE: Record<string, string> = {
  'password-validation': '새 비밀번호는 8자 이상 200자 이하여야 하고, 확인 칸과 같아야 해요.',
  'current-password-wrong': '현재 비밀번호가 맞지 않아요.',
  ...PHOTO_MESSAGES,
  'contact-consent': '주소와 사진을 저장하려면 개인정보 수집·이용에 동의해 주세요.',
  'photo-failed': '사진을 저장하는 곳에 문제가 생겨 올리지 못했어요. 잠시 후 다시 시도해 주세요.',
  'contact-delete-failed': '지우지 못했어요. 주소와 사진은 그대로 있어요. 잠시 후 다시 시도해 주세요.',
  failed: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
};

const WITHDRAW_ERROR: Record<string, { tone: 'caution' | 'negative'; title: string; desc?: string }> = {
  'active-enrollment': { tone: 'caution', title: '진행 중인 강좌가 있어 탈퇴할 수 없어요.', desc: '고객센터로 문의해 주세요.' },
  failed: { tone: 'negative', title: '탈퇴하지 못했어요.', desc: '잠시 후 다시 시도하거나 고객센터로 문의해 주세요.' },
  validation: { tone: 'negative', title: '탈퇴 사유를 선택해 주세요.' },
};

type Search = {
  tab?: string;
  withdrawError?: string;
  welcome?: string;
  settingsSuccess?: string;
  settingsError?: string;
  deleted?: string;
  deleteError?: string;
};

export default async function MyPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { tab, withdrawError, welcome, settingsSuccess, settingsError, deleted, deleteError } = await searchParams;
  const current = resolveMyTab(tab, Boolean(withdrawError || settingsSuccess || settingsError));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null; // proxy.ts가 비로그인 접근을 이미 차단한다

  const { data: profile } = await supabase
    .from('profiles')
    .select('name, email, phone, address, photo_path')
    .eq('id', user.id)
    .maybeSingle();
  const withdrawNotice = withdrawError ? WITHDRAW_ERROR[withdrawError] : undefined;

  return (
    <div className="mx-auto flex max-w-[1248px] flex-col gap-4 px-5 pb-12 pt-6 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-10 lg:px-6 lg:pb-[104px] lg:pt-12">
      <div className="flex min-w-0 flex-col gap-3 lg:gap-5">
        <h1 className="break-keep text-title-m2 text-ink lg:text-title-3">{profile?.name ? `${profile.name}님, 반가워요` : '내 강의실'}</h1>
        <MyMenu current={current} />
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        {welcome === '1' && (
          <>
            <Notice tone="positive">
              <p className="text-body-strong">가입이 끝났어요. 바라 평생교육원에 오신 것을 환영해요.</p>
              <p className="mt-1">다음부터는 이메일과 방금 입력한 비밀번호로 로그인해요.</p>
            </Notice>
            <PendingClaimNotice />
          </>
        )}
        {withdrawNotice && (
          <Notice tone={withdrawNotice.tone}>
            <p className="text-body-strong">{withdrawNotice.title}</p>
            {withdrawNotice.desc && <p className="mt-1">{withdrawNotice.desc}</p>}
          </Notice>
        )}
        {settingsSuccess && SETTINGS_SUCCESS_MESSAGE[settingsSuccess] && (
          <Notice tone="positive">{SETTINGS_SUCCESS_MESSAGE[settingsSuccess]}</Notice>
        )}
        {settingsError && <Notice tone="negative">{SETTINGS_ERROR_MESSAGE[settingsError] ?? SETTINGS_ERROR_MESSAGE.failed}</Notice>}

        {current === 'courses' && <CoursesTab userId={user.id} />}
        {current === 'applications' && <ApplicationList enrollments={await getMyEnrollments(user.id)} />}
        {current === 'certificates' && <CertificateList certificates={await getMyCertificatesWithCourse(user.id)} />}
        {current === 'diagnosis' && (
          <DiagnosisList results={await getMyDiagnosisResults()} deleted={deleted === '1'} deleteError={deleteError === '1'} />
        )}
        {current === 'profile' && (
          <ProfileSection
            name={profile?.name ?? ''}
            email={profile?.email ?? user.email ?? ''}
            phone={profile?.phone ?? null}
            address={profile?.address ?? null}
            hasPhoto={Boolean(profile?.photo_path)}
            photoError={settingsError?.startsWith('photo-') ? SETTINGS_ERROR_MESSAGE[settingsError] : undefined}
          />
        )}
      </div>
    </div>
  );
}

async function CoursesTab({ userId }: { userId: string }) {
  const [enrollments, diagnosisResults] = await Promise.all([getMyEnrollments(userId), getMyDiagnosisResults()]);
  const overviews = await getLearningOverview(
    userId,
    enrollments.filter((e) => e.status === 'approved').map((e) => e.courseId)
  );
  return <MyCourses enrollments={enrollments} overviews={overviews} latestDiagnosis={diagnosisResults[0] ?? null} />;
}
