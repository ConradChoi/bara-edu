import Footer from '@/components/layout/Footer';

// 강의 듣기 화면. 배우는 데 집중하도록 사이트 머리글 대신 화면마다 ClassroomShell의 짧은 머리글을 쓴다.
export default function ClassroomLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      {children}
      <Footer />
    </div>
  );
}
