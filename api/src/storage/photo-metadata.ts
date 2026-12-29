// 자격증용 사진에서 촬영 위치·기기·설명 같은 부가 정보를 뺀다. 화소는 다시 압축하지 않으므로 화질은 그대로다.
// 남기는 것: 색 정보(ICC)와 사진 방향. 방향을 버리면 휴대전화 사진이 옆으로 누워 보인다.
// 파일 끝 뒤에 붙은 데이터(움직이는 사진의 영상, 두 번째 사진)도 버린다. 거기에도 위치가 들어 있을 수 있다.
export type PhotoType = 'image/jpeg' | 'image/png' | 'image/webp';
export class InvalidPhoto extends Error {}

const ascii = (b: Buffer, at: number, n: number) => b.toString('latin1', at, at + n);

// TIFF(Exif 본문)의 첫 목록에서 방향(0x0112)만 읽는다. 읽을 수 없으면 1(그대로).
function orientationOf(tiff: Buffer): number {
  if (tiff.length < 8) return 1;
  const order = ascii(tiff, 0, 2);
  if (order !== 'II' && order !== 'MM') return 1;
  const u16 = (o: number) => (order === 'II' ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o));
  const ifd = order === 'II' ? tiff.readUInt32LE(4) : tiff.readUInt32BE(4);
  if (ifd + 2 > tiff.length) return 1;
  const count = u16(ifd);
  for (let i = 0; i < count; i++) {
    const at = ifd + 2 + i * 12;
    if (at + 12 > tiff.length) return 1;
    if (u16(at) !== 0x0112) continue;
    const v = u16(at + 8);
    return v >= 1 && v <= 8 ? v : 1;
  }
  return 1;
}

// 방향 하나만 담은 Exif 본문
function orientationTiff(value: number): Buffer {
  const b = Buffer.alloc(26);
  b.write('MM', 0, 'latin1');
  b.writeUInt16BE(42, 2);
  b.writeUInt32BE(8, 4);
  b.writeUInt16BE(1, 8);
  b.writeUInt16BE(0x0112, 10);
  b.writeUInt16BE(3, 12);
  b.writeUInt32BE(1, 14);
  b.writeUInt16BE(value, 18);
  return b;
}

function stripJpeg(b: Buffer): Buffer {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) throw new InvalidPhoto();
  const jfif: Buffer[] = [];
  const rest: Buffer[] = [];
  let orientation = 1;
  let scans = 0;
  let i = 2;
  while (i < b.length) {
    // 표식이 아닌 여분 바이트는 버리고 다음 표식을 찾는다(브라우저와 같다)
    while (i < b.length && b[i] !== 0xff) i++;
    while (b[i] === 0xff) i++; // 표식 앞의 채움 바이트
    const marker = b[i++];
    if (marker === 0x00) continue;
    if (marker === 0xd9) break;
    if (marker === undefined || i + 2 > b.length) {
      if (scans > 0) break; // 끝이 잘린 파일. 그림이 이미 있으면 브라우저처럼 받아 준다
      throw new InvalidPhoto();
    }
    const end = i + b.readUInt16BE(i);
    if (end < i + 2 || end > b.length) throw new InvalidPhoto();
    const segment = Buffer.concat([Buffer.from([0xff, marker]), b.subarray(i, end)]);
    const body = i + 2;
    if (marker === 0xe1 && ascii(b, body, 6) === 'Exif\0\0') orientation = orientationOf(b.subarray(body + 6, end));
    if (marker === 0xe0) {
      if (ascii(b, body, 5) === 'JFIF\0') jfif.push(segment);
    } else if (marker === 0xe2) {
      if (ascii(b, body, 12) === 'ICC_PROFILE\0') rest.push(segment);
    } else if (marker === 0xee) {
      if (ascii(b, body, 5) === 'Adobe') rest.push(segment); // 색 변환 방식
    } else if (!((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe)) {
      rest.push(segment);
    }
    i = end;
    if (marker !== 0xda) continue;
    // 그림 데이터: 다음 표식까지(FF00과 재시작 표식 D0~D7은 데이터의 일부)
    scans++;
    const from = i;
    while (i < b.length) {
      i = b.indexOf(0xff, i);
      if (i === -1 || i + 1 >= b.length) {
        i = b.length;
        break;
      }
      const next = b[i + 1];
      if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) i += 2;
      else break;
    }
    rest.push(b.subarray(from, i));
  }
  if (scans === 0) throw new InvalidPhoto();
  const exif: Buffer[] = [];
  if (orientation !== 1) {
    const tiff = orientationTiff(orientation);
    const head = Buffer.from([0xff, 0xe1, 0, 0]);
    head.writeUInt16BE(2 + 6 + tiff.length, 2);
    exif.push(head, Buffer.from('Exif\0\0', 'latin1'), tiff);
  }
  return Buffer.concat([Buffer.from([0xff, 0xd8]), ...jfif, ...exif, ...rest, Buffer.from([0xff, 0xd9])]);
}

// 그림과 색에 필요한 조각만 남긴다. PNG의 방향 정보는 드물어 남기지 않는다.
const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'cICP', 'pHYs', 'bKGD']);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function stripPng(b: Buffer): Buffer {
  if (!b.subarray(0, 8).equals(PNG_SIGNATURE)) throw new InvalidPhoto();
  const out: Buffer[] = [PNG_SIGNATURE];
  const seen = new Set<string>();
  let i = 8;
  while (!seen.has('IEND')) {
    if (i + 12 > b.length) {
      if (!seen.has('IDAT')) throw new InvalidPhoto();
      out.push(Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82])); // 끝 표식(IEND)이 빠진 파일
      break;
    }
    const end = i + 12 + b.readUInt32BE(i);
    if (end > b.length) throw new InvalidPhoto();
    const type = ascii(b, i + 4, 4);
    if (PNG_KEEP.has(type)) out.push(b.subarray(i, end));
    seen.add(type);
    i = end;
  }
  if (!seen.has('IHDR') || !seen.has('IDAT')) throw new InvalidPhoto();
  return Buffer.concat(out);
}

const WEBP_KEEP = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ICCP', 'ANIM', 'ANMF']);

function stripWebp(b: Buffer): Buffer {
  if (b.length < 20 || ascii(b, 0, 4) !== 'RIFF' || ascii(b, 8, 4) !== 'WEBP') throw new InvalidPhoto();
  const limit = Math.min(b.length, 8 + b.readUInt32LE(4));
  const chunks: Buffer[] = [];
  let header: Buffer | null = null;
  let orientation = 1;
  let picture = false;
  let i = 12;
  while (i + 8 <= limit) {
    const type = ascii(b, i, 4);
    const size = b.readUInt32LE(i + 4);
    const end = i + 8 + size;
    if (end > limit) throw new InvalidPhoto();
    if (type === 'EXIF') {
      const body = b.subarray(i + 8, end);
      orientation = orientationOf(ascii(body, 0, 6) === 'Exif\0\0' ? body.subarray(6) : body);
    }
    if (WEBP_KEEP.has(type)) {
      const chunk = Buffer.concat([b.subarray(i, end), Buffer.alloc(size % 2)]);
      if (type === 'VP8X' && size >= 10) header = chunk;
      if (type === 'VP8 ' || type === 'VP8L' || type === 'ANMF') picture = true;
      chunks.push(chunk);
    }
    i = end + (size % 2);
  }
  if (!picture) throw new InvalidPhoto();
  if (header) {
    header[8] &= ~0x0c; // Exif(0x08)·XMP(0x04)가 있다는 표시를 끈다
    if (orientation !== 1) {
      header[8] |= 0x08;
      const tiff = orientationTiff(orientation);
      const head = Buffer.alloc(8);
      head.write('EXIF', 0, 'latin1');
      head.writeUInt32LE(tiff.length, 4);
      chunks.push(head, tiff);
    }
  }
  const body = Buffer.concat(chunks);
  const riff = Buffer.alloc(12);
  riff.write('RIFF', 0, 'latin1');
  riff.writeUInt32LE(4 + body.length, 4);
  riff.write('WEBP', 8, 'latin1');
  return Buffer.concat([riff, body]);
}

export function stripPhotoMetadata(body: Buffer, type: PhotoType): Buffer {
  return type === 'image/jpeg' ? stripJpeg(body) : type === 'image/png' ? stripPng(body) : stripWebp(body);
}
