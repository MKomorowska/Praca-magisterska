export const CACHE_LIST_KEY = 'blog:list';
export const CACHE_GALLERY_KEY = 'blog:gallery';
export const CACHE_HERO_KEY = 'blog:hero';
export const SSG_REBUILD_QUEUE_KEY = 'ssg:rebuild';

export function cachePostKey(slug: string): string {
  return `blog:post:${slug}`;
}
