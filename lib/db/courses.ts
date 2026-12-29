import 'server-only';
import { apiFetch } from './api';
import { readSession } from './session-cookie';

// 강좌별 승인 인원수. 실패하면 던진다(다른 조회와 같다).
export async function getSeatsTakenApi(courseIds: string[]): Promise<Record<string, number>> {
  const r = await apiFetch<{ data: { courseId: string; taken: number }[] }>('/v1/op/courses.seatsTaken', { method: 'POST', body: { params: { courseIds } } });
  if (!r.ok) throw new Error(`courses.seatsTaken failed: ${r.status}`);
  return Object.fromEntries(r.data.data.map((c) => [c.courseId, c.taken]));
}

export type MyCourse = { id: string; slug: string; title: string; fee: number };

// 로그인한 본인이 신청했거나 수료한 강좌. 공개가 끝난 강좌도 들어 있다.
export async function getMyCourses(): Promise<MyCourse[]> {
  const r = await apiFetch<{ data: MyCourse[] }>('/v1/op/courses.mine', { method: 'POST', session: await readSession(), body: { params: {} } });
  if (!r.ok) throw new Error(`courses.mine failed: ${r.status}`);
  return r.data.data;
}
