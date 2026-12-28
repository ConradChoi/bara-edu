import { unstable_rethrow } from 'next/navigation';
import { BANNER_MAX } from '@/lib/banner-rules';
import { createClient } from '@/lib/db/server';

export type BannerContent = {
  title: string;
  body: string | null;
  linkLabel: string;
  linkUrl: string;
  imageUrl: string | null;
};
export type HomeBanner = BannerContent & { id: string; isActive: boolean; updatedAt: string };

type Row = {
  id: string;
  title: string;
  body: string | null;
  link_label: string;
  link_url: string;
  image_type: string | null;
  is_active: boolean;
  updated_at: string;
};

export const bannerImageVersion = (updatedAt: string) => Date.parse(updatedAt);

const mapRow = (r: Row): HomeBanner => ({
  id: r.id,
  title: r.title,
  body: r.body,
  linkLabel: r.link_label,
  linkUrl: r.link_url,
  // 사진은 한동안 저장되므로 고친 시각을 붙여 새 사진을 받게 한다. 이 값이 다르면 사진을 주지 않는다.
  imageUrl: r.image_type ? `/banner-image/${r.id}?v=${bannerImageVersion(r.updated_at)}` : null,
  isActive: r.is_active,
  updatedAt: r.updated_at,
});

async function fetchBanners(activeOnly: boolean): Promise<HomeBanner[]> {
  const supabase = await createClient();
  // image_data는 크므로 여기서 읽지 않는다.
  let query = supabase.from('home_banners').select('id, title, body, link_label, link_url, image_type, is_active, updated_at');
  // 관리자로 로그인하면 숨긴 배너도 읽히므로 조건을 직접 건다.
  if (activeOnly) query = query.eq('is_active', true).limit(BANNER_MAX);
  const { data, error } = await query.order('order', { ascending: true }).order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as Row[]).map(mapRow);
}

export const getAllBanners = () => fetchBanners(false);

// 조회가 실패해도 홈은 떠야 한다(기본 배너가 나온다).
export async function getHomeBanners(): Promise<HomeBanner[]> {
  try {
    return await fetchBanners(true);
  } catch (err) {
    unstable_rethrow(err);
    console.error('[home] banner lookup failed', err);
    return [];
  }
}
