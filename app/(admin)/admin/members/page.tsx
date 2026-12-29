import type { Metadata } from 'next';
import Link from 'next/link';
import AdminTable from '@/components/admin/AdminTable';
import MemberRowActions from '@/components/admin/MemberRowActions';
import Notice from '@/components/admin/Notice';
import StatusBadge from '@/components/admin/StatusBadge';
import { HAS_HISTORY, MEMBER_DONE, memberError, memberFilter, memberListUrl } from '@/lib/member-delete';
import { getAdminMembers, getMemberIdsWithHistory, logAdminListView } from '@/lib/supabase/admin-queries';
import type { ProfileStatus } from '@/lib/types';

export const metadata: Metadata = { title: '회원 관리 | 관리자' };

const STATUS_LABEL: Record<ProfileStatus, string> = { active: '활동중', withdrawn: '탈퇴' };

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; done?: string; error?: string }>;
}) {
  const { q, status, done, error } = await searchParams;
  const filter = memberFilter(status);
  const [members, withHistory] = await Promise.all([
    getAdminMembers({ q, status: filter === 'hidden' ? 'all' : filter, role: 'learner', hidden: filter === 'hidden' ? 'only' : 'exclude' }),
    getMemberIdsWithHistory(),
  ]);
  await logAdminListView(filter === 'hidden' ? '숨긴 회원 목록' : '회원 목록', members.map((m) => m.id), {
    status: filter === 'hidden' ? 'all' : filter,
    searched: Boolean(q?.trim()),
  });
  // 숨긴 회원은 검색에 나오지 않는다. 회원 문의에 "가입 정보가 없다"고 잘못 답하지 않게 몇 명이 빠졌는지 알려 준다.
  const hiddenMatches = q?.trim() && filter !== 'hidden' ? (await getAdminMembers({ q, role: 'learner', hidden: 'only' })).length : 0;
  const view = { q: q ?? '', status: filter };

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[20px] font-semibold text-n-9">회원 관리</h1>

      {done && MEMBER_DONE[done] && (
        <Notice tone="success" role="status">
          {MEMBER_DONE[done]}
        </Notice>
      )}
      {error && (
        <Notice tone="danger" role="alert">
          {memberError(error)}
        </Notice>
      )}

      <form className="flex gap-2" method="get">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="이름 또는 이메일 검색"
          className="h-10 flex-1 rounded-md border border-n-3 bg-n-0 px-3 text-[13px]"
        />
        <select
          name="status"
          defaultValue={filter}
          className="h-10 rounded-md border border-n-3 bg-n-0 px-2.5 text-[13px]"
        >
          <option value="all">전체</option>
          <option value="active">활동중</option>
          <option value="withdrawn">탈퇴</option>
          <option value="hidden">숨긴 회원</option>
        </select>
        <button type="submit" className="h-10 rounded-pill border border-n-3 px-4 text-[13px] font-medium text-n-7">
          검색
        </button>
      </form>

      {hiddenMatches > 0 && (
        <p className="text-[13px] text-n-7">
          숨긴 회원 중에도 검색 결과가 {hiddenMatches}명 있어요.{' '}
          <Link href={memberListUrl({ q: view.q, status: 'hidden' })} className="font-medium text-indigo underline">
            숨긴 회원에서 보기
          </Link>
        </p>
      )}

      <AdminTable>
        <thead>
          <tr>
            <th>이름</th>
            <th>이메일</th>
            <th>연락처</th>
            <th>가입일</th>
            <th>이메일 인증</th>
            <th>상태</th>
            <th>관리</th>
          </tr>
        </thead>
        <tbody>
          {members.length === 0 ? (
            <tr>
              <td colSpan={7} className="py-10 text-center text-n-6">
                검색 결과가 없어요
              </td>
            </tr>
          ) : (
            members.map((m) => (
              <tr key={m.id}>
                <td>
                  <Link href={`/admin/members/${m.id}`} className="font-medium text-n-9">
                    {m.name}
                  </Link>
                </td>
                <td>{m.email ?? '-'}</td>
                <td>{m.phone ?? '-'}</td>
                <td>{new Date(m.createdAt).toLocaleDateString('ko-KR')}</td>
                <td>
                  {m.emailConfirmed === null ? (
                    <span className="text-n-6">확인불가</span>
                  ) : (
                    <StatusBadge tone={m.emailConfirmed ? 'success' : 'warning'}>
                      {m.emailConfirmed ? '인증완료' : '가입 마무리 전'}
                    </StatusBadge>
                  )}
                </td>
                <td>
                  <StatusBadge tone={m.status === 'withdrawn' ? 'neutral' : 'success'}>
                    {STATUS_LABEL[m.status]}
                  </StatusBadge>
                </td>
                <td>
                  <MemberRowActions member={{ id: m.id, name: m.name, email: m.email }} hidden={filter === 'hidden'} hasHistory={withHistory.has(m.id)} view={view} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </AdminTable>
      {members.some((m) => withHistory.has(m.id)) && <p className="break-keep text-[13px] text-n-7">「삭제 불가」 회원은 {HAS_HISTORY}</p>}
    </div>
  );
}
