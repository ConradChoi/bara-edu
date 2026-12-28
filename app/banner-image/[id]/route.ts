import { bannerImageVersion } from '@/lib/banners';
import { BANNER_MAX } from '@/lib/banner-rules';
import { createClient } from '@/lib/db/server';
import { isUuid } from '@/lib/utils';

type Db = Awaited<ReturnType<typeof createClient>>;

// 사진은 DB에서 한 번에 약 800KB를 읽어야 한다. 누가 주소를 바꿔 가며 계속 불러도 작은 API 서버가 버티도록
// 맞는 주소만 받고, 읽은 사진은 앱 서버 메모리에 몇 장만 둔다. 공개 여부는 매번 확인한다.
const cache = new Map<string, Promise<Buffer | null>>();

function readImage(supabase: Db, id: string, version: string): Promise<Buffer | null> {
  const key = `${id}:${version}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const load = (async () => {
    const { data, error } = await supabase.from('home_banners').select('image_data').eq('id', id).maybeSingle();
    if (error || !data?.image_data) return null;
    return Buffer.from(data.image_data, 'base64');
  })();
  cache.set(key, load);
  for (const old of cache.keys()) {
    if (cache.size <= BANNER_MAX) break;
    cache.delete(old);
  }
  // 실패한 조회는 남기지 않는다.
  const drop = () => cache.get(key) === load && cache.delete(key);
  load.then((image) => image ?? drop(), drop);
  return load;
}

const empty = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

// 홈 배너 사진. 숨긴 배너는 관리자에게만 보이고(RLS), 그 응답은 저장하지 않는다.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const version = /^\?v=(\d{1,16})$/.exec(new URL(request.url).search)?.[1];
  if (!isUuid(id) || !version) return empty(404);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('home_banners')
    .select('image_type, is_active, updated_at')
    .eq('id', id)
    .maybeSingle();
  if (error) return empty(503);
  if (!data?.image_type || String(bannerImageVersion(data.updated_at)) !== version) return empty(404);

  const image = await readImage(supabase, id.toLowerCase(), version);
  if (!image) return empty(503);
  return new Response(new Uint8Array(image), {
    headers: {
      'Content-Type': data.image_type,
      'X-Content-Type-Options': 'nosniff',
      // 숨기거나 지운 사진이 오래 남지 않게 한 시간만 저장한다.
      'Cache-Control': data.is_active ? 'public, max-age=3600' : 'private, no-store',
    },
  });
}
