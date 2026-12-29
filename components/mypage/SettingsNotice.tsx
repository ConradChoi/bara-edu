'use client';

import type { ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';

// 주소에 결과 값이 있는 동안만 보인다. 내 정보 폼이 새 오류를 받으면 주소의 값을 지워 지난 안내를 숨긴다.
export default function SettingsNotice({ children }: { children: ReactNode }) {
  const search = useSearchParams();
  return search.has('settingsSuccess') || search.has('settingsError') ? children : null;
}
