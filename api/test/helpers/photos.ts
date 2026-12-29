// 테스트용 작은 사진. 조각의 길이·종류만 맞고 화소는 의미가 없다.
const chunk = (type: string, body: Buffer) => {
  const b = Buffer.alloc(12 + body.length);
  b.writeUInt32BE(body.length, 0);
  b.write(type, 4, 'latin1');
  body.copy(b, 8);
  return b;
};
const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// 전체 크기가 정확히 total 바이트인 PNG
export function png(total: number, extra: [string, string][] = []): Buffer {
  const mid = extra.map(([t, v]) => chunk(t, Buffer.from(v)));
  const fixed = 8 + 25 + 12 + 12 + mid.reduce((n, m) => n + m.length, 0);
  return Buffer.concat([SIG, chunk('IHDR', Buffer.alloc(13)), ...mid, chunk('IDAT', Buffer.alloc(total - fixed, 7)), chunk('IEND', Buffer.alloc(0))]);
}

const seg = (marker: number, body: Buffer) => {
  const h = Buffer.from([0xff, marker, 0, 0]);
  h.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([h, body]);
};

// 방향과 위치 글자를 담은 Exif 본문(리틀 엔디언, 휴대전화 사진과 같은 순서)
export function tiff(orientation: number, secret: string): Buffer {
  const b = Buffer.alloc(26);
  b.write('II', 0, 'latin1');
  b.writeUInt16LE(42, 2);
  b.writeUInt32LE(8, 4);
  b.writeUInt16LE(1, 8);
  b.writeUInt16LE(0x0112, 10);
  b.writeUInt16LE(3, 12);
  b.writeUInt32LE(1, 14);
  b.writeUInt16LE(orientation, 18);
  return Buffer.concat([b, Buffer.from(secret)]);
}

export const JPEG_SCAN = Buffer.from([1, 2, 0xff, 0x00, 3, 0xff, 0xd0, 4, 5]); // FF00과 재시작 표식 포함
export function jpeg(orientation: number, secret: string): Buffer {
  const exif = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff(orientation, secret)]);
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    seg(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'latin1')),
    seg(0xe1, exif),
    seg(0xe1, Buffer.from(`http://ns.adobe.com/xap/1.0/\0${secret}`)),
    seg(0xe2, Buffer.from('ICC_PROFILE\0색정보')),
    seg(0xe2, Buffer.from(`MPF\0${secret}`)),
    seg(0xed, Buffer.from(`Photoshop 3.0\0${secret}`)),
    seg(0xfe, Buffer.from(secret)),
    seg(0xdb, Buffer.alloc(65, 1)),
    seg(0xc2, Buffer.alloc(15, 1)),
    seg(0xda, Buffer.alloc(6, 1)), JPEG_SCAN,
    seg(0xda, Buffer.alloc(6, 2)), JPEG_SCAN, // 나눠 그리는(progressive) 사진은 그림 데이터가 여러 번 나온다
    Buffer.from([0xff, 0xd9]),
    Buffer.from(`뒤에 붙은 영상 ${secret}`),
  ]);
}

export function webp(orientation: number, secret: string): Buffer {
  const c = (type: string, body: Buffer) => {
    const h = Buffer.alloc(8);
    h.write(type, 0, 'latin1');
    h.writeUInt32LE(body.length, 4);
    return Buffer.concat([h, body, Buffer.alloc(body.length % 2)]);
  };
  const body = Buffer.concat([
    c('VP8X', Buffer.from([0x2c, 0, 0, 0, 1, 0, 0, 1, 0, 0])),
    c('ICCP', Buffer.from('icc')),
    c('VP8 ', Buffer.alloc(21, 3)),
    c('EXIF', tiff(orientation, secret)),
    c('XMP ', Buffer.from(secret)),
  ]);
  const h = Buffer.alloc(12);
  h.write('RIFF', 0, 'latin1');
  h.writeUInt32LE(4 + body.length, 4);
  h.write('WEBP', 8, 'latin1');
  return Buffer.concat([h, body, Buffer.from(secret)]);
}
