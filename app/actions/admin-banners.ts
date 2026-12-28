'use server';

import { redirect } from 'next/navigation';
import { BANNER_IMAGE_MAX_BYTES, BANNER_LIMITS, BANNER_MAX, type BannerError } from '@/lib/banner-rules';
import { detectImageMimeType } from '@/lib/image-validation';
import { PHOTO_TYPES } from '@/lib/photo-rules';
import { requireAdminClient } from '@/lib/supabase/require-admin';

const PAGE = '/admin/banners';
const done = (success: string): never => redirect(`${PAGE}?success=${success}`);
const fail = (error: BannerError): never => redirect(`${PAGE}?error=${error}`);

// 사이트 안 주소만. "//다른사이트"처럼 밖으로 나가는 모양은 막는다(DB 제약과 같은 규칙).
const INTERNAL_PATH = /^\/($|[^/\\\s][^\\\s]*$)/;

function readText(formData: FormData) {
  const text = (name: string) => {
    const v = formData.get(name);
    return typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim() : '';
  };
  // 줄바꿈은 한 번까지. 나머지는 빈칸으로 바꾼다.
  const twoLines = (v: string) => {
    const [first, ...rest] = v.split(/\s*\n\s*/);
    return rest.length ? `${first}\n${rest.join(' ')}` : first;
  };
  const title = twoLines(text('title'));
  const body = twoLines(text('body'));
  const linkLabel = text('linkLabel');
  const linkUrl = text('linkUrl');
  const ok =
    title && title.length <= BANNER_LIMITS.title &&
    body.length <= BANNER_LIMITS.body &&
    linkLabel && linkLabel.length <= BANNER_LIMITS.linkLabel &&
    linkUrl.length <= 300 && INTERNAL_PATH.test(linkUrl);
  return ok ? { title, body: body || null, link_label: linkLabel, link_url: linkUrl } : null;
}

// 새 사진이 없으면 null, 쓸 수 없는 사진이면 오류 이름. 형식은 파일 이름이 아니라 내용으로 본다.
async function readImage(formData: FormData) {
  const file = formData.get('image');
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > BANNER_IMAGE_MAX_BYTES) return 'image-too-large' as const;
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = detectImageMimeType(bytes);
  if (!type || !PHOTO_TYPES.includes(type)) return 'image-invalid' as const;
  return { image_type: type, image_data: bytes.toString('base64') };
}

// 추가·수정은 실패하면 화면을 옮기지 않고 이유를 돌려준다(적은 글이 남도록, BannerForm).
type Failed = { error: BannerError };

export async function createBanner(formData: FormData): Promise<Failed> {
  const supabase = await requireAdminClient();
  const text = readText(formData);
  if (!text) return { error: 'validation' };
  const image = await readImage(formData);
  if (typeof image === 'string') return { error: image };

  const { data: rows, error: listError } = await supabase.from('home_banners').select('order');
  if (listError || !rows) return { error: 'failed' };
  if (rows.length >= BANNER_MAX) return { error: 'max-reached' };

  const order = Math.max(-1, ...rows.map((r) => r.order as number)) + 1;
  const { error } = await supabase.from('home_banners').insert({ ...text, ...image, order });
  return error ? { error: 'failed' } : done('created');
}

export async function updateBanner(id: string, formData: FormData): Promise<Failed> {
  const supabase = await requireAdminClient();
  const text = readText(formData);
  if (!text) return { error: 'validation' };
  const picked = await readImage(formData);
  if (typeof picked === 'string') return { error: picked };
  const image = picked ?? (formData.get('removeImage') === 'on' ? { image_type: null, image_data: null } : null);

  const { data, error } = await supabase
    .from('home_banners')
    .update({ ...text, ...image, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id');
  if (error) return { error: 'failed' };
  return data?.length ? done('updated') : { error: 'already-processed' };
}

export async function setBannerActive(id: string, isActive: boolean) {
  const supabase = await requireAdminClient();
  const { data, error } = await supabase.from('home_banners').update({ is_active: isActive }).eq('id', id).select('id');
  if (error) return fail('failed');
  return data?.length ? done(isActive ? 'shown' : 'hidden') : fail('already-processed');
}

export async function moveBanner(id: string, step: -1 | 1) {
  const supabase = await requireAdminClient();
  const { data: rows, error } = await supabase
    .from('home_banners')
    .select('id, order')
    .order('order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error || !rows) return fail('failed');

  const from = rows.findIndex((r) => r.id === id);
  const to = from + (step === 1 ? 1 : -1);
  if (from < 0) return fail('already-processed');
  if (to < 0 || to >= rows.length) redirect(PAGE);

  [rows[from], rows[to]] = [rows[to], rows[from]];
  for (const [i, r] of rows.entries()) {
    if (r.order === i) continue;
    const { error: moveError } = await supabase.from('home_banners').update({ order: i }).eq('id', r.id);
    if (moveError) return fail('failed');
  }
  return done('reordered');
}

export async function deleteBanner(id: string) {
  const supabase = await requireAdminClient();
  const { error } = await supabase.from('home_banners').delete().eq('id', id);
  return error ? fail('failed') : done('deleted');
}
