import { expect, test } from 'vitest';
import { InvalidPhoto, stripPhotoMetadata } from '../src/storage/photo-metadata.js';
import { JPEG_SCAN, jpeg, png, webp } from './helpers/photos.js';

const SECRET = 'GPS-37.47-126.86';
const count = (b: Buffer, x: Buffer) => b.toString('latin1').split(x.toString('latin1')).length - 1;

test('JPEG: 위치·기기·설명과 파일 뒤에 붙은 데이터를 지우고 색 정보·방향·그림은 남긴다', () => {
  const out = stripPhotoMetadata(jpeg(6, SECRET), 'image/jpeg');
  expect(out.includes(SECRET)).toBe(false);
  expect(out.includes('MPF')).toBe(false);
  expect(out.includes('ICC_PROFILE')).toBe(true);
  expect(count(out, JPEG_SCAN)).toBe(2);
  expect(out.subarray(-2)).toEqual(Buffer.from([0xff, 0xd9]));
  const at = out.indexOf('Exif\0\0');
  expect(at).toBeGreaterThan(out.indexOf('JFIF')); // JFIF가 맨 앞이어야 한다
  expect(out.readUInt16BE(at + 6 + 18)).toBe(6);
  expect(stripPhotoMetadata(out, 'image/jpeg')).toEqual(out); // 두 번 해도 같다
});

test('JPEG: 방향이 보통이면 Exif를 아예 남기지 않는다', () => {
  expect(stripPhotoMetadata(jpeg(1, SECRET), 'image/jpeg').includes('Exif')).toBe(false);
});

test('JPEG: 끝이 잘린 사진은 받아 주고 끝 표식을 붙인다', () => {
  const full = jpeg(1, SECRET);
  const cut = full.subarray(0, full.lastIndexOf(JPEG_SCAN) + 5);
  const out = stripPhotoMetadata(cut, 'image/jpeg');
  expect(out.includes(SECRET)).toBe(false);
  expect(out.subarray(-2)).toEqual(Buffer.from([0xff, 0xd9]));
});

test('조각 사이의 여분 바이트나 빠진 끝 표식은 고쳐서 받는다', () => {
  const src = jpeg(6, SECRET);
  const at = src.indexOf('JFIF') - 4 + 18; // JFIF 조각 바로 뒤
  const padded = Buffer.concat([src.subarray(0, at), Buffer.from([0, 0, 0xff, 0]), src.subarray(at)]);
  expect(stripPhotoMetadata(padded, 'image/jpeg')).toEqual(stripPhotoMetadata(src, 'image/jpeg'));
  const p = png(200);
  const out = stripPhotoMetadata(p.subarray(0, p.length - 12), 'image/png');
  expect(out.subarray(0, -12)).toEqual(p.subarray(0, -12));
  expect(out.subarray(-8, -4).toString()).toBe('IEND');
});

test('PNG: 글·Exif·시각 조각과 끝 뒤 데이터를 지운다', () => {
  const src = Buffer.concat([png(400, [['eXIf', SECRET], ['iTXt', SECRET], ['tEXt', SECRET], ['tIME', '1234567'], ['iCCP', 'color']]), Buffer.from(SECRET)]);
  const out = stripPhotoMetadata(src, 'image/png');
  expect(out.includes(SECRET)).toBe(false);
  expect(out.includes('tIME')).toBe(false);
  expect(out.includes('iCCP')).toBe(true);
  expect(stripPhotoMetadata(out, 'image/png')).toEqual(out);
});

test('WebP: Exif·XMP를 지우고 방향만 남기며 전체 크기 표시를 맞춘다', () => {
  const out = stripPhotoMetadata(webp(8, SECRET), 'image/webp');
  expect(out.includes(SECRET)).toBe(false);
  expect(out.includes('XMP ')).toBe(false);
  expect(out.readUInt32LE(4)).toBe(out.length - 8);
  expect(out[20] & 0x0c).toBe(0x08);
  expect(out.readUInt16BE(out.indexOf('EXIF') + 8 + 18)).toBe(8);
  const plain = stripPhotoMetadata(webp(1, SECRET), 'image/webp');
  expect(plain.includes('EXIF')).toBe(false);
  expect(plain[20] & 0x0c).toBe(0);
});

test('사진으로 읽을 수 없으면 거절한다(무한 반복·범위 밖 읽기 없음)', () => {
  const types = ['image/jpeg', 'image/png', 'image/webp'] as const;
  for (const [i, src] of [jpeg(6, SECRET), png(200), webp(6, SECRET)].entries()) {
    expect(() => stripPhotoMetadata(Buffer.from('사진 아님, 그냥 글자입니다'), types[i])).toThrow(InvalidPhoto);
    // 어디서 잘리거나 어느 바이트가 바뀌어도 결과를 주거나 InvalidPhoto만 던진다
    for (let n = 0; n < src.length; n++) {
      const broken = Buffer.from(src);
      broken[n] ^= 0xff;
      for (const b of [src.subarray(0, n), broken]) {
        try {
          stripPhotoMetadata(b, types[i]);
        } catch (e) {
          expect(e).toBeInstanceOf(InvalidPhoto);
        }
      }
    }
  }
});
