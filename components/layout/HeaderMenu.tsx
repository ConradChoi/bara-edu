'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CloseIcon, MenuIcon } from '@/components/ui/icons';

// 머리글의 펼침 메뉴. PC 「전체 분야」와 모바일 메뉴가 함께 쓴다.
// Esc·바깥 누르기·초점이 밖으로 나감·안쪽 링크·버튼(폼) 선택으로 닫힌다. Esc는 메뉴 버튼으로 초점을 돌려준다.
export default function HeaderMenu({
  label,
  iconOnly = false,
  buttonClassName,
  panelClassName,
  children,
}: {
  label: string;
  iconOnly?: boolean;
  buttonClassName: string;
  panelClassName: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const Icon = open ? CloseIcon : MenuIcon;
  return (
    <div
      ref={rootRef}
      onBlur={(e) => {
        // 창 전환처럼 옮겨 갈 곳이 없는 blur(relatedTarget 없음)에는 닫지 않는다.
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={iconOnly ? label : undefined}
        onClick={() => setOpen((v) => !v)}
        className={buttonClassName}
      >
        <Icon className={iconOnly ? 'h-[26px] w-[26px]' : 'h-[22px] w-[22px]'} />
        {!iconOnly && label}
      </button>
      <div
        id={panelId}
        hidden={!open}
        onClick={(e) => {
          if ((e.target as Element).closest('a')) setOpen(false);
        }}
        // 로그아웃처럼 폼을 보내는 항목. 같은 레이아웃으로 돌아오면 열린 상태가 남으므로 여기서 닫는다.
        onSubmit={() => setOpen(false)}
        className={panelClassName}
      >
        {children}
      </div>
    </div>
  );
}
