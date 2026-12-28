'use client';

import { useState } from 'react';
import { FOCUS } from '@/components/ui/Button';

// 제출에 실패해도 쓴 글이 남도록 값을 직접 들고 있는다. 제출되면 부모가 key를 바꿔 비운다.
export default function AssignmentContent() {
  const [content, setContent] = useState('');
  return (
    <textarea
      id="assignment-content"
      name="content"
      required
      value={content}
      onChange={(e) => setContent(e.target.value)}
      placeholder="내용을 쓰거나 링크를 붙여 넣으세요"
      className={`min-h-[160px] w-full rounded-control border border-line-strong bg-white px-4 py-3 text-body text-ink placeholder:text-ink-muted ${FOCUS}`}
    />
  );
}
