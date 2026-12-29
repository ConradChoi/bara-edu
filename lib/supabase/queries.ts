import { cache } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { getMyCourses, getSeatsTakenApi } from '@/lib/db/courses';
import { createClient } from '@/lib/db/server';
import type { BankAccount, Category, Course, CourseQualification, CourseMaterial, CourseMaterialKind, EnrollmentStatus, LessonMode } from '@/lib/types';

type CategoryRow = {
  id: string;
  name: string;
  parent_id: string | null;
  depth: number;
  order: number;
  is_active: boolean;
  is_certification: boolean;
};

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    parentId: row.parent_id,
    depth: row.depth as 1 | 2 | 3,
    order: row.order,
    isActive: row.is_active,
    isCertification: row.is_certification,
  };
}

// admin-queries.ts/classroom-queries.ts도 courses 테이블을 그대로 조회하므로, 컬럼 목록·행
// 타입·매핑 함수를 여기서 한 번만 정의하고 재사용한다 — 이전에는 courses 필드를 추가할
// 때마다(total_hours/start_date/end_date/schedule_type/requires_certificate_info/
// requires_exam 등) 세 파일을 전부 손으로 동기화해야 했다(반복 지적된 기술부채, 2026-09-10 해소).
export const COURSE_COLUMNS =
  'id, slug, title, category_id, description, instructor, fee, seats, total_hours, start_date, end_date, schedule_type, requires_certificate_info, government_support, status, requires_exam, exam_pass_score, exam_max_attempts, recruit_status, next_recruit_note, qualification_name, qualification_type, qualification_number, qualification_issuer, qualification_issue_fee';

export type CourseRow = {
  id: string;
  slug: string;
  title: string;
  category_id: string;
  description: string;
  instructor: string;
  fee: number;
  seats: number;
  total_hours: number | null;
  start_date: string | null;
  end_date: string | null;
  schedule_type: Course['scheduleType'];
  requires_certificate_info: boolean;
  government_support: boolean;
  status: Course['status'];
  requires_exam: boolean;
  exam_pass_score: number | null;
  exam_max_attempts: number | null;
  recruit_status: Course['recruitStatus'];
  next_recruit_note: string | null;
  qualification_name: string | null;
  qualification_type: CourseQualification['type'] | null;
  qualification_number: string | null;
  qualification_issuer: string | null;
  qualification_issue_fee: number | null;
};

export function mapCourseRow(row: CourseRow): Course {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    categoryId: row.category_id,
    description: row.description,
    instructor: row.instructor,
    fee: row.fee,
    seats: row.seats,
    totalHours: row.total_hours,
    startDate: row.start_date,
    requiresExam: row.requires_exam,
    examPassScore: row.exam_pass_score,
    examMaxAttempts: row.exam_max_attempts,
    endDate: row.end_date,
    scheduleType: row.schedule_type,
    requiresCertificateInfo: row.requires_certificate_info,
    governmentSupport: row.government_support,
    status: row.status,
    recruitStatus: row.recruit_status,
    nextRecruitNote: row.next_recruit_note,
    qualification:
      row.qualification_name && row.qualification_type && row.qualification_number && row.qualification_issuer
        ? {
            name: row.qualification_name,
            type: row.qualification_type,
            number: row.qualification_number,
            issuer: row.qualification_issuer,
            issueFee: row.qualification_issue_fee,
          }
        : null,
  };
}

// 머리글과 본문이 같은 요청에서 함께 부르므로 요청마다 한 번만 조회한다(React cache).
export const getCategoryTree = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, parent_id, depth, order, is_active, is_certification')
    .order('depth', { ascending: true })
    .order('order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data as CategoryRow[]).map(mapCategory);
});

// 방문자에게 카테고리 칩/배지로 노출할 때만 쓴다. getCategoryTree()는 Admin이 비활성
// 카테고리도 계속 관리(과거 강좌 재배정 등)할 수 있어야 해서 일부러 필터링하지 않는다
// — 공개 화면(홈, /courses)에서 비활성 카테고리가 그대로 새어나가던 걸 홈 화면 작업 중
// 발견했다(service-planner 점검, 2026-08-10).
export async function getActiveCategoryTree(): Promise<Category[]> {
  const categories = await getCategoryTree();
  return categories.filter((c) => c.isActive);
}

// 상위 카테고리 선택 시 하위 전체 포함 (F-PUB-2). Admin 카테고리 삭제/비활성화 시
// "본인+하위가 쓰이고 있는지" 판정에도 재사용한다(module-lms-6).
export function collectDescendantIds(categoryId: string, categories: Category[]): string[] {
  const ids = [categoryId];
  const children = categories.filter((c) => c.parentId === categoryId);
  for (const child of children) {
    ids.push(...collectDescendantIds(child.id, categories));
  }
  return ids;
}

// 홈의 바로가기와 강좌 구역이 함께 부르므로 요청마다 한 번만 조회한다(React cache).
export const getPublicCourses = cache(async (categoryId?: string): Promise<Course[]> => {
  const supabase = await createClient();
  let query = supabase
    .from('courses')
    .select(COURSE_COLUMNS)
    .in('status', ['active', 'upcoming']);

  if (categoryId) {
    const categories = await getCategoryTree();
    const ids = collectDescendantIds(categoryId, categories);
    query = query.in('category_id', ids);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as CourseRow[]).map(mapCourseRow);
});

// status 필터는 애플리케이션 코드가 아니라 RLS(courses_public_select/courses_enrolled_select)에
// 맡긴다 — 여기서 in('status', [...])로 한 번 더 거르면, closed로 바뀐 강좌를 계속 봐야 하는
// 승인된 학습자(RLS는 허용)까지 404가 나는 문제가 있었다(module-lms-7 통합 점검, 2026-08-09).
export async function getCourseBySlug(slug: string): Promise<Course | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('courses')
    .select(COURSE_COLUMNS)
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapCourseRow(data as CourseRow) : null;
}

export async function getCategoryById(id: string, categories: Category[]): Promise<Category | undefined> {
  return categories.find((c) => c.id === id);
}

// 강좌 상세(/courses/[slug])에 노출할 커리큘럼 미리보기. 강의실(learn/*) 전용 필드인
// online_meeting_url/online_scheduled_at/offline_location_name/offline_address는 일부러
// select하지 않는다 — 신청·승인 전 방문자에게 회의 참여 링크나 오프라인 수업 장소까지
// 미리 노출할 이유가 없다(관리자 요청, 2026-08-26: 강좌 상세에 커리큘럼 노출).
export type PublicLessonPreview = {
  id: string;
  title: string;
  lessonMode: LessonMode;
  hasQuiz: boolean;
  hasAssignment: boolean;
};

// 강좌 카드의 강의 수. 등록된 강의가 없는 강좌는 결과에 없다.
// 덧붙이는 정보라 조회가 실패해도 목록은 보여 준다(강의 수만 빠진다).
export async function getLessonCounts(courseIds: string[]): Promise<Record<string, number>> {
  if (courseIds.length === 0) return {};
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from('lessons').select('course_id').in('course_id', courseIds);
    if (error) throw new Error(error.message);

    return (data as { course_id: string }[]).reduce<Record<string, number>>((acc, row) => {
      acc[row.course_id] = (acc[row.course_id] ?? 0) + 1;
      return acc;
    }, {});
  } catch (err) {
    unstable_rethrow(err);
    console.error('[courses] lesson count lookup failed', err);
    return {};
  }
}

export async function getPublicLessonsForCourse(courseId: string): Promise<PublicLessonPreview[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('lessons')
    .select('id, title, lesson_mode, has_quiz, has_assignment')
    .eq('course_id', courseId)
    .order('order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data as { id: string; title: string; lesson_mode: PublicLessonPreview['lessonMode']; has_quiz: boolean; has_assignment: boolean }[]).map(
    (row) => ({
      id: row.id,
      title: row.title,
      lessonMode: row.lesson_mode,
      hasQuiz: row.has_quiz,
      hasAssignment: row.has_assignment,
    })
  );
}

// 강좌 교재(주교재/보조교재) — RLS가 courses_public_select/courses_enrolled_select와
// 동일한 기준(공개 강좌는 전체 공개, 승인된 학습자는 강좌 상태 무관 접근)이라 공개 강좌
// 상세(/courses/[slug])와 강의실(learn/*) 양쪽에서 이 함수 하나를 그대로 재사용한다
// (관리자 요청, 2026-08-30 — 구매 URL까지 있어 학습자에게 노출하는 정보이므로 lessons
// 미리보기처럼 필드를 따로 가릴 이유가 없다).
export type CourseMaterialRow = {
  id: string;
  course_id: string;
  kind: CourseMaterialKind;
  title: string;
  publisher: string | null;
  purchase_url: string | null;
  order: number;
};

// admin-queries.ts의 getAdminCourseById()도 이 매퍼를 재사용한다 — Course 매핑이
// queries.ts/admin-queries.ts/classroom-queries.ts 3곳에 중복돼 있던 것과 같은 문제가
// 여기서도 반복되지 않도록, 처음부터 매퍼를 export해 한 곳에서만 관리한다.
export function mapCourseMaterialRow(row: CourseMaterialRow): CourseMaterial {
  return {
    id: row.id,
    courseId: row.course_id,
    kind: row.kind,
    title: row.title,
    publisher: row.publisher,
    purchaseUrl: row.purchase_url,
    order: row.order,
  };
}

export async function getCourseMaterialsForCourse(courseId: string): Promise<CourseMaterial[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('course_materials')
    .select('id, course_id, kind, title, publisher, purchase_url, order')
    .eq('course_id', courseId)
    .order('order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data as CourseMaterialRow[]).map(mapCourseMaterialRow);
}

// 입금 계좌 목록 — RLS가 전체 공개(select using (true))이므로 관리자 화면도 이 함수를
// 그대로 재사용한다(admin-queries.ts에 별도 함수를 두지 않음).
export async function getBankAccounts(): Promise<BankAccount[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('bank_accounts')
    .select('id, bank_name, account_number, account_holder, order')
    .order('order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data as { id: string; bank_name: string; account_number: string; account_holder: string; order: number }[]).map((row) => ({
    id: row.id,
    bankName: row.bank_name,
    accountNumber: row.account_number,
    accountHolder: row.account_holder,
    order: row.order,
  }));
}

// 정원 마감 판정 기준: 승인된(approved) 신청 건수 (flows.md Q3 — 정원 마감은 승인 시점 기준)
export async function getApprovedSeatsTaken(courseIds: string[]): Promise<Record<string, number>> {
  if (courseIds.length === 0) return {};
  // 신청 표는 본인 것만 읽을 수 있어 인원수는 API가 세어 준다.
  // 세지 못해도 강좌·신청 화면은 열려야 한다. 정원은 신청할 때 API가 다시 본다.
  return getSeatsTakenApi(courseIds).catch((e: unknown) => {
    console.error('[seats] count failed', e instanceof Error ? e.message : 'unknown');
    return {};
  });
}

// 'expired'는 아직 어떤 코드도 자동 기록하지 않는다(design.md 3.2 구현 메모) —
// payment_due_at을 넘긴 pending 건은 여기서 파생 상태로만 만료 처리한다.
// Admin 신청·입금 목록(module-lms-6)에서도 동일한 파생 규칙을 재사용한다.
export function deriveStatus(status: EnrollmentStatus, paymentDueAt: string): EnrollmentStatus {
  if (status === 'pending' && new Date(paymentDueAt) < new Date()) return 'expired';
  return status;
}

export type MyEnrollment = {
  id: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  // 공개가 끝난 강좌는 상세 화면이 열리지 않는다
  coursePublic: boolean;
  fee: number;
  status: EnrollmentStatus;
  paymentDueAt: string;
  createdAt: string;
  rejectionReason: string | null;
};

type EnrollmentWithCourseRow = {
  id: string;
  course_id: string;
  status: EnrollmentStatus;
  payment_due_at: string;
  created_at: string;
  rejection_reason: string | null;
  // PostgREST 임베디드 조회는 FK가 있어도 RLS에 막히면 null을 돌려준다(행이 걸러지는 게
  // 아니라 이 필드만 null) — .courses.title처럼 바로 접근하면 그 경우 페이지 전체가
  // 죽는다(2026-10-06, 마이페이지/수강신청 화면에서 실제 크래시 리포트로 발견).
  courses: { title: string; slug: string; fee: number } | null;
};

export async function getMyEnrollments(userId: string): Promise<MyEnrollment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('enrollments')
    .select('id, course_id, status, payment_due_at, created_at, rejection_reason, courses(title, slug, fee)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  const rows = data as unknown as EnrollmentWithCourseRow[];
  // 공개가 끝난 강좌는 courses가 null이다(RLS). 그때만 본인 강좌 정보를 따로 받는다. 관리자는 모든 강좌가 보여 해당 없다.
  const hidden = rows.some((row) => !row.courses) ? await getMyCourses().catch(() => []) : [];
  return rows.map((row) => {
    const course = row.courses ?? hidden.find((c) => c.id === row.course_id);
    return {
      id: row.id,
      courseId: row.course_id,
      courseTitle: course?.title ?? '(알 수 없음)',
      courseSlug: course?.slug ?? '',
      coursePublic: row.courses !== null,
      fee: course?.fee ?? 0,
      status: deriveStatus(row.status, row.payment_due_at),
      paymentDueAt: row.payment_due_at,
      createdAt: row.created_at,
      rejectionReason: row.rejection_reason,
    };
  });
}

export type MyEnrollmentForCourse = {
  id: string;
  status: EnrollmentStatus;
  paymentDueAt: string;
  rejectionReason: string | null;
};

export async function getMyEnrollmentForCourse(
  userId: string,
  courseId: string
): Promise<MyEnrollmentForCourse | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('enrollments')
    .select('id, status, payment_due_at, rejection_reason')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    id: data.id,
    status: deriveStatus(data.status, data.payment_due_at),
    paymentDueAt: data.payment_due_at,
    rejectionReason: data.rejection_reason,
  };
}

// 수강신청 확인 화면에서 주소/사진 등록 여부를 미리 보여주기 위한 최소 조회.
// 사진은 private 버킷 경로만 있으면 되고(서명 URL은 본인 신청 화면에서는 필요 없음,
// Admin 회원상세에서만 필요), 이미 등록됐는지 여부만 boolean으로 넘긴다.
export type MyContactInfo = { address: string | null; hasPhoto: boolean };

export async function getMyContactInfo(userId: string): Promise<MyContactInfo> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('profiles').select('address, photo_path').eq('id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  return { address: data?.address ?? null, hasPhoto: Boolean(data?.photo_path) };
}

export type LegalDocument = { slug: string; title: string; content: string; version: number };

// version을 생략하면 지금 게시중인 최신본을 반환한다(기존 동작 그대로 — submitDiagnosis()의
// 동의 스냅샷, /legal/[slug] 기본 화면 등 대부분의 호출부가 이 방식을 쓴다). version을
// 지정하면 그 버전이 "한 번이라도 게시된 적 있는" 경우에만(published_at is not null)
// 반환한다 — 게시된 적 없는 미완성 초안이 새 버전 열람 경로로 새는 것을 막는다.
// (대표 요청, 2026-09-15: "이전 버전을 select해서 볼 수가 없다" — 지금까지는 게시 즉시
// 이전 버전이 완전히 사라지는 것처럼 보였는데, 실제로는 is_published만 false로 바뀌고
// 행 자체는 남아있었다. 조회 경로가 없었을 뿐이다.)
// 바닥글과 본문이 같은 문서를 함께 찾으므로 요청마다 한 번만 조회한다(React cache).
export const getLegalDocument = cache(async (slug: string, version?: number): Promise<LegalDocument | null> => {
  const supabase = await createClient();
  let query = supabase.from('legal_documents').select('slug, title, content, version').eq('slug', slug);
  query = version ? query.eq('version', version).not('published_at', 'is', null) : query.eq('is_published', true);

  const { data, error } = await query.order('version', { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  return data as LegalDocument | null;
});

export type LegalDocumentVersionMeta = { version: number; publishedAt: string; isCurrent: boolean };

// 한 번이라도 게시된 적 있는 버전만 이력에 노출한다 — 작성 중인 미게시 초안은 제외.
export async function getLegalDocumentVersions(slug: string): Promise<LegalDocumentVersionMeta[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('legal_documents')
    .select('version, published_at, is_published')
    .eq('slug', slug)
    .not('published_at', 'is', null)
    .order('version', { ascending: false });

  if (error) throw new Error(error.message);
  return (data as { version: number; published_at: string; is_published: boolean }[]).map((row) => ({
    version: row.version,
    publishedAt: row.published_at,
    isCurrent: row.is_published,
  }));
}

