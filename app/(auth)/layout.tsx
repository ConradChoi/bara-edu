import AppHeader from '@/components/layout/AppHeader';
import Footer from '@/components/layout/Footer';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <AppHeader kind="public" />
      <main className="flex-1 px-5 pb-14 pt-9 md:bg-surface-subtle md:pb-[104px] md:pt-[72px]">
        <div className="mx-auto w-full max-w-[480px] md:rounded-panel md:border md:border-line md:bg-white md:p-10">{children}</div>
      </main>
      <Footer />
    </div>
  );
}
