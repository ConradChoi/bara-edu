import type { Metadata } from 'next';
import AuthForm from '@/components/auth/AuthForm';

export const metadata: Metadata = { title: '회원가입 | 바라 평생교육원' };

// 이메일은 주소(URL)로 받지 않는다 — 접근 로그·Referer·방문 기록에 남지 않게.
export default function SignUpPage() {
  return <AuthForm mode="signup" />;
}
