'use client';

import { PENDING_CLAIM_KEY } from '@/components/diagnosis/selfcheck-draft';

// [회원가입] 클릭 시 localStorage에 "이메일 인증 후 이 결과 페이지로 돌아가라"는 라우팅
// 힌트만 남긴다(회원가입은 이메일 인증이라는 비동기 왕복을 거쳐 로그인처럼 `?redirect=`를
// 왕복시킬 방법이 없다 — flows.md Q10 확정). 이 값은 순전히 "어디로 돌려보낼지"만 정할 뿐
// 귀속 여부를 좌우하지 않는다 — 결과 화면에서 늘 본인 확인 버튼을 눌러야
// 연결된다(함께 쓰는 기기에서 다음 사람이 가입해도 앞사람의 결과가 붙지 않게).
export default function PendingClaimLink({ token, className, children }: { token: string; className?: string; children: React.ReactNode }) {
  return (
    <a
      href="/sign-up"
      className={className}
      onClick={() => {
        try {
          window.localStorage.setItem(PENDING_CLAIM_KEY, JSON.stringify({ token, savedAt: Date.now() }));
        } catch {
          // localStorage 접근 불가(프라이빗 브라우징 등) — 가입 자체는 계속 진행,
          // 다만 이메일 인증 후 자동으로 결과로 돌아오지는 못한다(허용 가능한 열화).
        }
      }}
    >
      {children}
    </a>
  );
}
