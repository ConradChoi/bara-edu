import type { ReactNode } from 'react';

// 문항 하나(퀴즈·자격시험·자가진단). 번호와 질문이 답 칸 묶음의 이름이 된다.
// field: 오류 때 화면을 옮길 자리의 이름(data-field).
export default function QuestionFieldset({
  no,
  question,
  field,
  error,
  children,
}: {
  no: number;
  question: string;
  field?: string;
  error?: string;
  children: ReactNode;
}) {
  const errorId = error && field ? `${field}-error` : undefined;
  return (
    <fieldset
      data-field={field}
      aria-describedby={errorId}
      className={`min-w-0 rounded-panel border bg-white p-5 lg:p-7 ${error ? 'border-negative ring-1 ring-negative' : 'border-line'}`}
    >
      {/* float: legend가 테두리 위에 걸치지 않고 상자 안에 놓이게 한다. */}
      <legend className="float-left mb-1.5 w-full break-keep text-body-strong text-ink">
        {no}. {question}
      </legend>
      <div className="clear-both">{children}</div>
      {error && (
        <p id={errorId} className="mt-1.5 text-small text-negative-strong">
          {error}
        </p>
      )}
    </fieldset>
  );
}
