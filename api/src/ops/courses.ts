import { z } from 'zod';
import { defineOp } from './registry.js';

// 강좌별 승인 인원수. 신청 표는 본인 것만 읽을 수 있어(RLS) 방문자 화면이 정원 마감을 알 수 없으므로 인원수만 돌려준다.
export const coursesSeatsTaken = defineOp({
  name: 'courses.seatsTaken',
  access: 'public',
  params: z.object({ courseIds: z.array(z.guid()).max(500) }).strict(),
  async run({ tx }, { courseIds }) {
    const r = await tx.query<{ courseId: string; taken: number }>(
      `select course_id as "courseId", count(*)::int as taken from enrollments
        where status = 'approved' and course_id = any($1::uuid[]) group by course_id`,
      [courseIds],
    );
    return r.rows;
  },
});

// 본인이 신청했거나 수료한 강좌의 기본 정보. 공개가 끝난 강좌는 강좌 표에서 읽을 수 없어(RLS)
// 신청 내역·입금 안내·수료증에 이름과 금액이 비는 것을 막는다.
export const coursesMine = defineOp({
  name: 'courses.mine',
  access: 'service',
  params: z.object({}).strict(),
  async run({ tx, userId }) {
    if (!userId) throw new Error('session required');
    const r = await tx.query<{ id: string; slug: string; title: string; fee: number }>(
      `select c.id, c.slug, c.title, c.fee from courses c
        where exists (select 1 from enrollments e where e.course_id = c.id and e.user_id = $1)
           or exists (select 1 from certificates t where t.course_id = c.id and t.user_id = $1)`,
      [userId],
    );
    return r.rows;
  },
});
