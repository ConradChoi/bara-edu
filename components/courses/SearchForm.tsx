'use client';

import { Suspense } from 'react';
import Form from 'next/form';
import { usePathname, useSearchParams } from 'next/navigation';
import { FOCUS } from '@/components/ui/Button';
import { SearchIcon } from '@/components/ui/icons';
import { cleanKeyword, KEYWORD_MAX } from '@/lib/course-search';

type Props = { placeholder: string };

function Fields({ placeholder, keyword }: Props & { keyword: string }) {
  return (
    <Form
      action="/courses"
      role="search"
      aria-label="강좌 검색"
      className="flex h-12 items-center rounded-full border-2 border-brand-700 bg-white pl-5 pr-1 focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-brand-700 lg:h-[52px] lg:pl-6"
    >
      <input
        // 다른 검색어로 옮겨 가면 칸도 그 검색어로 바꾼다.
        key={keyword}
        type="search"
        name="q"
        aria-label="검색어"
        placeholder={placeholder}
        defaultValue={keyword}
        maxLength={KEYWORD_MAX}
        enterKeyHint="search"
        autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-muted"
      />
      <button
        type="submit"
        aria-label="검색"
        className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-brand-700 hover:bg-brand-50 ${FOCUS}`}
      >
        <SearchIcon />
      </button>
    </Form>
  );
}

function FieldsFromUrl(props: Props) {
  const pathname = usePathname();
  const q = useSearchParams()?.get('q');
  return <Fields {...props} keyword={pathname === '/courses' ? cleanKeyword(q ?? undefined) : ''} />;
}

export default function SearchForm(props: Props) {
  return (
    <Suspense fallback={<Fields {...props} keyword="" />}>
      <FieldsFromUrl {...props} />
    </Suspense>
  );
}
