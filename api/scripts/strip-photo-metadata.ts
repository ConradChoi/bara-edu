// 이미 저장된 자격증용 사진에서 촬영 위치·기기 정보를 지운다(새로 올리는 사진은 API가 저장 전에 지운다).
// 실행(서버에서 개발 담당만): node dist/scripts/strip-photo-metadata.js [--apply]
//   기본은 확인만 한다(바꾸지 않음). --apply를 주면 바뀌는 사진만 다시 저장한다. 여러 번 실행해도 안전하다.
// profiles에 경로가 있는 사진만 본다. 경로 없이 남은 파일은 버킷 목록과 따로 대조해야 한다.
// 출력은 개수와 회원 id(문제가 있을 때)뿐이다. 이름·사진 내용은 출력하지 않는다.
// 저장 직전에 파일이 그대로인지 다시 본다. 그 확인과 저장 사이(요청 한 번)에 회원이 사진을 바꾸면 옛 사진이 남을 수 있으므로
// 이용이 적은 시간에 실행한다. 버킷 버전 관리가 켜져 있으면 옛 파일이 이전 버전으로 남으니 먼저 확인한다.
import { pathToFileURL } from 'node:url';
import type pg from 'pg';
import { loadConfig } from '../src/config.js';
import { createPool } from '../src/db/pool.js';
import { withService } from '../src/db/context.js';
import { stripPhotoMetadata, type PhotoType } from '../src/storage/photo-metadata.js';
import { resolveMfaKeyring, resolveServiceKey } from '../src/secrets.js';
import { S3Storage } from '../src/storage/s3.js';
import type { Storage } from '../src/storage/storage.js';

const TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export type StripCounts = { total: number; clean: number; changed: number; missing: number; skipped: number; failed: number };

export async function stripStoredPhotos(pool: pg.Pool, storage: Storage, apply: boolean, out: (line: string) => void): Promise<StripCounts> {
  const rows = (await withService(pool, (tx) => tx.query<{ id: string }>("select id from profiles where photo_path = id::text || '/photo' order by id"))).rows;
  const n: StripCounts = { total: rows.length, clean: 0, changed: 0, missing: 0, skipped: 0, failed: 0 };
  for (const { id } of rows) {
    const key = `${id}/photo`;
    try {
      const o = await storage.get(key);
      if (!o) {
        n.missing++;
        out(`파일 없음 ${id}`);
        continue;
      }
      if (!TYPES.includes(o.contentType)) throw new Error('UnknownType');
      const next = stripPhotoMetadata(o.body, o.contentType as PhotoType);
      if (next.equals(o.body)) {
        n.clean++;
        continue;
      }
      let written = true;
      if (apply) {
        // 회원 행을 잠근 채 저장한다: 그 사이의 주소·사진 지우기와 탈퇴는 이 저장이 끝난 뒤 진행된다
        await withService(pool, async (tx) => {
          const still = await tx.query('select 1 from profiles where id = $1 and photo_path = $2 for update', [id, key]);
          const now = still.rowCount ? await storage.get(key) : null;
          written = Boolean(now?.body.equals(o.body));
          if (written) await storage.put(key, next, o.contentType);
        });
      }
      if (written) n.changed++;
      else n.skipped++;
    } catch (e) {
      n.failed++;
      out(`읽을 수 없음 ${id} (${e instanceof Error ? e.name : 'unknown'})`);
    }
  }
  out(`사진 ${n.total}장: ${apply ? '지움' : '지울 것'} ${n.changed}, 이미 깨끗함 ${n.clean}, 파일 없음 ${n.missing}, 그 사이 바뀜 ${n.skipped}, 읽을 수 없음 ${n.failed}`);
  return n;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = loadConfig(process.env, { serviceKey: await resolveServiceKey(process.env), mfaKeyring: await resolveMfaKeyring(process.env) });
  if (!config.s3Bucket) throw new Error('S3_BUCKET is required');
  const pool = createPool(config.databaseUrl);
  try {
    const n = await stripStoredPhotos(pool, new S3Storage(config.s3Bucket, config.awsRegion), process.argv.includes('--apply'), console.log);
    process.exitCode = n.failed ? 1 : 0;
  } finally {
    await pool.end();
  }
}
