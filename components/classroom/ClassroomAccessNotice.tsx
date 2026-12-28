import ClassroomShell from '@/components/classroom/ClassroomShell';
import { ButtonLink } from '@/components/ui/Button';

// F-LRN-6 / flows.md §2.3 원문: "입금 확인 후 이용 가능해요"
export default function ClassroomAccessNotice({
  courseTitle,
  reason,
}: {
  courseTitle: string;
  reason: 'not-enrolled' | 'not-approved' | 'no-lessons';
}) {
  const message = {
    'not-approved': '입금 확인 후 이용 가능해요',
    'not-enrolled': '수강 신청 후 이용할 수 있어요',
    'no-lessons': '아직 등록된 강의가 없어요',
  }[reason];

  return (
    <ClassroomShell courseTitle={courseTitle}>
      <div className="flex flex-col items-start gap-5 px-5 pt-10 lg:px-0">
        <h1 className="break-keep text-title-m2 text-ink">{message}</h1>
        <ButtonLink href="/my">내 강의실로 가기</ButtonLink>
      </div>
    </ClassroomShell>
  );
}
