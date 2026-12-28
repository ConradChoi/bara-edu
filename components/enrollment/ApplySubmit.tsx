'use client';

import { useFormStatus } from 'react-dom';
import { Button } from '@/components/ui/Button';

// 사진을 올리는 동안 시간이 걸려 두 번 누르기 쉽다. 보내는 동안에는 막는다.
export default function ApplySubmit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" full disabled={pending} aria-busy={pending}>
      {pending ? '신청하는 중이에요' : '신청 확정하기'}
    </Button>
  );
}
