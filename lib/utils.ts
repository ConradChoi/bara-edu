export function formatFee(fee: number): string {
  if (fee === 0) return '무료';
  return fee.toLocaleString('ko-KR') + '원';
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

// 주소로 받은 id를 DB에 넘기기 전에 확인한다(형식이 틀리면 DB가 오류를 내 500 화면이 된다).
export const isUuid = (value: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
