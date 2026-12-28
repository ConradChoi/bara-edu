'use client';

import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { FOCUS } from '@/components/ui/Button';
import { PHOTO_MAX_BYTES, PHOTO_MESSAGES, PHOTO_TYPES } from '@/lib/photo-rules';

// 자격증용 사진 고르기. 고른 파일 이름은 브라우저 기본 표시를 그대로 쓴다.
// 형식·크기가 맞지 않으면 바로 알리고 보내지 않는다 — 서버에서 돌아오면 적은 주소까지 지워지기 때문이다.
// optional: 내 정보처럼 사진 없이도 저장할 수 있는 곳.
export default function PhotoField({ hasPhoto, optional = false, serverError }: { hasPhoto: boolean; optional?: boolean; serverError?: string }) {
  const required = !hasPhoto && !optional;
  // undefined: 아직 고르지 않음(서버가 돌려준 오류를 보인다)
  const [problem, setProblem] = useState<string | null | undefined>(undefined);
  // 서버 오류로 돌아오면 주소의 ?error만 바뀌고 이 상태는 남는다. 제출이 끝날 때 비워 서버 오류가 보이게 한다.
  const { pending } = useFormStatus();
  const [wasPending, setWasPending] = useState(false);
  if (pending !== wasPending) {
    setWasPending(pending);
    if (!pending) setProblem(undefined);
  }
  const error = problem === undefined ? serverError : problem;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="photo" className="text-body-strong text-ink">
        자격증용 사진 1장{required && <span aria-hidden="true"> *</span>}
      </label>
      {hasPhoto && <p className="text-body text-ink-body break-keep">등록한 사진이 있어요. 바꿀 때만 새로 골라 주세요.</p>}
      <input
        id="photo"
        name="photo"
        type="file"
        accept={PHOTO_TYPES.join(',')}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby="photo-note"
        onChange={(e) => {
          const file = e.target.files?.[0];
          const next = !file
            ? null
            : file.type && !PHOTO_TYPES.includes(file.type) // 형식을 모르는 기기는 서버가 파일 내용으로 확인한다
              ? PHOTO_MESSAGES['photo-invalid']
              : file.size > PHOTO_MAX_BYTES
                ? PHOTO_MESSAGES['photo-too-large']
                : null;
          e.target.setCustomValidity(next ?? '');
          setProblem(next);
        }}
        className={`w-full min-w-0 cursor-pointer rounded-control border bg-white px-4 py-3.5 text-body text-ink-body file:mr-3.5 file:min-h-11 file:cursor-pointer file:rounded-control file:border file:border-solid file:border-brand-200 file:bg-white file:px-5 file:text-button file:text-brand-700 hover:file:bg-brand-50 ${
          error ? 'border-negative ring-1 ring-negative' : 'border-line-strong'
        } ${FOCUS}`}
      />
      <p id="photo-note" aria-live="polite" className={`text-small break-keep ${error ? 'text-negative-strong' : 'text-ink-muted'}`}>
        {error ?? 'JPG, PNG, WebP 파일, 5MB까지 올릴 수 있어요.'}
      </p>
    </div>
  );
}
