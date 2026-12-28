'use client';

import { useId, useState, type ChangeEvent } from 'react';
import { BANNER_IMAGE_MAX_BYTES, BANNER_IMAGE_MAX_WIDTH } from '@/lib/banner-rules';

// 사진을 올리기 전에 브라우저에서 JPG로 줄인다. 다시 그리므로 촬영 위치 같은 사진 속 정보도 빠진다.
async function shrink(file: File): Promise<File | null> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, BANNER_IMAGE_MAX_WIDTH / bitmap.width, BANNER_IMAGE_MAX_WIDTH / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // 투명한 곳은 JPG에서 검게 되므로 흰 바탕을 깐다.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.5, 0.3]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size <= BANNER_IMAGE_MAX_BYTES) return new File([blob], 'banner.jpg', { type: 'image/jpeg' });
  }
  return null;
}

export default function BannerImageField({ hasImage = false }: { hasImage?: boolean }) {
  const id = useId();
  const [message, setMessage] = useState('');

  const onChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    input.setCustomValidity('');
    if (!file) return setMessage('');
    // 줄이는 동안에는 저장을 막는다. 원본이 나가거나 사진 없이 저장되지 않게.
    input.value = '';
    input.setCustomValidity('사진을 줄이고 있어요. 잠시만 기다려 주세요.');
    setMessage('사진을 줄이고 있어요.');
    const small = await shrink(file).catch(() => null);
    input.setCustomValidity('');
    if (!small) return setMessage('이 사진은 쓸 수 없어요. JPG, PNG, WebP 사진을 골라 주세요.');
    const transfer = new DataTransfer();
    transfer.items.add(small);
    input.files = transfer.files;
    setMessage(`사진을 준비했어요(${Math.ceil(small.size / 1024)}KB). 저장을 눌러야 올라가요.`);
  };

  return (
    <div className="flex flex-col gap-1 text-[12.5px] text-n-7">
      <label htmlFor={id}>사진 (선택{hasImage ? ', 고르면 지금 사진을 바꿔요' : ''})</label>
      <input
        id={id}
        type="file"
        name="image"
        accept="image/jpeg,image/png,image/webp"
        aria-describedby={`${id}-help`}
        onChange={onChange}
        className="text-[13px] file:mr-2 file:cursor-pointer file:rounded-pill file:border file:border-solid file:border-n-3 file:bg-n-0 file:px-3 file:py-1.5 file:text-[12.5px] file:text-n-9"
      />
      <p id={`${id}-help`} className="text-n-6">
        가로로 긴 사진이 좋아요. PC에서는 왼쪽에 글이 놓이니 중요한 부분이 오른쪽에 있는 사진을 골라 주세요.
      </p>
      <p role="status" className="font-medium text-n-9">
        {message}
      </p>
      {hasImage && (
        <label className="flex items-center gap-1.5">
          <input type="checkbox" name="removeImage" /> 지금 사진 지우기
        </label>
      )}
    </div>
  );
}
