import { expect, test } from 'vitest';
import { isContactPhone, looksRandomName } from '@/lib/signup-guard';

test('연락처: 국내 번호와 +로 시작하는 해외 번호는 받는다', () => {
  for (const ok of ['010-1234-5678', '01012345678', '010 1234 5678', '010.1234.5678', '02-123-4567', '(031) 123-4567', '070-1234-5678', '0505-1234-5678', '011-123-4567', '+82 10-1234-5678', '+82 (0)10-1234-5678', '82 10 1234 5678', '+82-2-123-4567', '+1 415-555-0123', '+81 90 1234 5678', '(+82) 10-1234-5678', '010–1234–5678', '\u202d010-1234-5678\u202c', '０１０-1234-5678', '010/1234/5678', '0014155550123'])
    expect(isContactPhone(ok), ok).toBe(true);
});

test('연락처: 0으로 시작하지 않는 번호, 짧거나 긴 번호, 글자가 섞인 값은 받지 않는다', () => {
  for (const bad of ['5551234567', '9999999999', '415-555-0123', '000123456789', '1234', '010-1234', '0000000000', '0101234567890123', '전화번호', 'a@b.kr', '+', '-', '010-1234-5678 (집)'])
    expect(isContactPhone(bad), bad).toBe(false);
});

test('이름: 무작위로 섞은 긴 영문만 걸린다', () => {
  for (const bad of ['qWeRtYuIoPaSdFgH', 'xkQmZtRbvLwPnAcDyE', 'aBcdefghijklmnopQRsTUv']) expect(looksRandomName(bad), bad).toBe(true);
  // 경계: 12자·전환 3번부터. 붙여 쓴 영문 이름도 드물게 걸리며, 안내대로 띄어 쓰면 통과한다
  expect(looksRandomName('aBaBaBaaaaaa')).toBe(true);
  expect(looksRandomName('aBaBaBaaaaa')).toBe(false);
  expect(looksRandomName('aBaBaaaaaaaa')).toBe(false);
  expect(looksRandomName('KimMinJiPark')).toBe(true);
  expect(looksRandomName('Kim MinJi Park')).toBe(false);
  for (const ok of ['홍길동', '남궁민수', 'Gildong Hong', 'HONGGILDONGHONG', 'honggildonghong', 'McDonald', 'HongGilDong', 'Christopherson', 'Jean Claude Van Damme', "O'Connor", 'DeShawnMcArthur Lee'])
    expect(looksRandomName(ok), ok).toBe(false);
});
