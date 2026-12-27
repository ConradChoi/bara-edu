import FactList from '@/components/ui/FactList';
import type { CourseQualification } from '@/lib/types';

const TYPE_LABEL: Record<CourseQualification['type'], string> = { registered: '등록민간자격', certified: '공인민간자격' };

// 자격 안내 표. 관리자가 자격 정보를 모두 입력한 강좌에서만 렌더링한다. 제목은 쓰는 화면이 붙인다.
export default function QualificationInfo({ qualification: q, fee }: { qualification: CourseQualification; fee: number }) {
  const rows: [string, string][] = [
    ['자격 이름', q.name],
    ['자격 종류', TYPE_LABEL[q.type]],
    [q.type === 'certified' ? '공인번호' : '등록번호', q.number],
    ['관리기관', q.issuer],
  ];
  if (q.issueFee !== null) {
    const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
    rows.push(['발급비', q.issueFee === 0 ? '없음' : won(q.issueFee)]);
    rows.push(['총비용', q.issueFee === 0 ? won(fee) : `${won(fee + q.issueFee)} (수강료 ${won(fee)} + 발급비 ${won(q.issueFee)})`]);
  }

  return (
    <div className="rounded-card border border-line px-[22px] py-5">
      <FactList items={rows} />
      {q.type === 'registered' && (
        <p className="mt-4 border-t border-line pt-4 text-body text-ink-body">이 자격은 등록민간자격이며, 국가공인 자격이 아니에요.</p>
      )}
    </div>
  );
}
