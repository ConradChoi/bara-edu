import { FOCUS } from '@/components/ui/Button';
import Logo from '@/components/ui/Logo';

// 루트 폴백 오류 화면(404, app/error.tsx, 503) 전용 간이 머리글. 세션·분야를 조회하지 않고 링크는 로고 하나뿐이다.
// 로고 크기와 좌우 여백은 AppHeader와 같다 — 오류 화면으로 넘어가도 로고가 바뀌어 보이지 않게.
// 일반 <a>(전체 새로고침): 클라이언트 라우터 상태가 손상됐을 수 있는 화면이라 next/link를 쓰지 않는다.
export default function ErrorHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-[60px] max-w-[1248px] items-center px-5 lg:h-[92px] lg:px-6">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- 전체 새로고침이 목적인 일반 앵커 */}
        <a href="/" className={`inline-flex min-h-11 items-center rounded-tag ${FOCUS}`}>
          <Logo />
        </a>
      </div>
    </header>
  );
}
