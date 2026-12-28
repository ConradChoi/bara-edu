import { CARD } from '@/components/mypage/styles';
import { formatDateOnlyDisplay, toKstDateKey } from '@/lib/kst';
import type { MyCertificate } from '@/lib/supabase/classroom-queries';

export default function CertificateList({ certificates }: { certificates: MyCertificate[] }) {
  return (
    <section className={CARD}>
      <h2 className="text-title-3 text-ink">수료증</h2>
      {certificates.length === 0 ? (
        <div className="mt-3 flex flex-col gap-1">
          <p className="text-body text-ink">아직 발급된 수료증이 없어요</p>
          <p className="break-keep text-body text-ink-muted">수료 조건을 모두 채우면 강의실에서 발급받을 수 있어요.</p>
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {certificates.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 py-5 last:pb-0">
              <p className="break-keep text-title-4 text-ink">{c.courseTitle}</p>
              <p className="text-body text-ink-muted">{formatDateOnlyDisplay(toKstDateKey(c.issuedAt))} 발급</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
