import type { CourseQualification } from '@/lib/types';

const TYPE_LABEL: Record<CourseQualification['type'], string> = { registered: '등록민간자격', certified: '공인민간자격' };

// 자격 안내. 관리자가 자격 정보를 모두 입력한 강좌에서만 렌더링한다.
export default function QualificationInfo({ qualification: q, fee }: { qualification: CourseQualification; fee: number }) {
  const rows: [string, string][] = [
    ['자격 이름', q.name],
    ['자격 종류', TYPE_LABEL[q.type]],
    [q.type === 'certified' ? '공인번호' : '등록번호', q.number],
    ['관리기관', q.issuer],
  ];
  if (q.issueFee !== null) {
    const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;
    rows.push(['자격증 발급비', q.issueFee === 0 ? '없음' : won(q.issueFee)]);
    rows.push(['총비용', q.issueFee === 0 ? won(fee) : `${won(fee + q.issueFee)} (수강료 ${won(fee)} + 발급비 ${won(q.issueFee)})`]);
  }

  return (
    <section className="mt-8 flex flex-col gap-2">
      <h2 className="text-[15px] font-semibold text-n-9">자격 안내</h2>
      <div className="rounded-lg border border-n-3 bg-n-0 p-4 text-[13px]">
        <dl className="flex flex-col gap-2">
          {rows.map(([label, value]) => (
            <div key={label} className="flex gap-3">
              <dt className="w-[92px] shrink-0 text-n-6">{label}</dt>
              <dd className="min-w-0 break-words font-medium text-n-9">{value}</dd>
            </div>
          ))}
        </dl>
        {q.type === 'registered' && (
          <p className="mt-3 border-t border-n-3 pt-3 text-n-7">이 자격은 등록민간자격이며, 국가공인 자격이 아니에요.</p>
        )}
      </div>
    </section>
  );
}
