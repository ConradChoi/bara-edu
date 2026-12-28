import { notFound, redirect } from 'next/navigation';
import ClassroomAccessNotice from '@/components/classroom/ClassroomAccessNotice';
import { findNextLesson } from '@/lib/learning';
import { getClassroomAccess, getCourseForClassroom, getLessonsForClassroom, getProgressLessonIds } from '@/lib/supabase/classroom-queries';
import { createClient } from '@/lib/db/server';

// 아직 마치지 않은 첫 강의로 보내는 진입점(모두 마쳤으면 첫 강의). 미승인이면 접근 차단 안내(F-LRN-6)를 여기서 보여준다.
export default async function ClassroomEntryPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/sign-in');

  const course = await getCourseForClassroom(courseId);
  if (!course) notFound();

  const access = await getClassroomAccess(user.id, courseId);
  if (!access.allowed) {
    return <ClassroomAccessNotice courseTitle={course.title} reason={access.reason} />;
  }

  const [lessons, doneIds] = await Promise.all([getLessonsForClassroom(courseId), getProgressLessonIds(user.id, courseId)]);
  const next = findNextLesson(lessons, doneIds);
  if (!next) return <ClassroomAccessNotice courseTitle={course.title} reason="no-lessons" />;

  redirect(`/learn/${courseId}/${next.id}`);
}
