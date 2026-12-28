'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';

// 폼 보내기 버튼. 보내는 동안 다시 눌리지 않는다. 640px 미만은 가로로 꽉 찬다.
export default function SubmitButton({ children, pendingLabel }: { children: ReactNode; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-col sm:flex-row">
      <Button type="submit" disabled={pending}>
        {pending ? pendingLabel : children}
      </Button>
    </div>
  );
}
