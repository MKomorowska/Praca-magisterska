import type { BlogPost, BlogPostSummary, GallerySection } from 'blog-types';
import { Redis } from 'ioredis';
import { CACHE_GALLERY_KEY, CACHE_HERO_KEY, CACHE_LIST_KEY, cachePostKey } from './keys.js';

let redis: Redis | null = null;

export function getRedis(): Redis | null {
  return redis;
}

export async function connectRedis(): Promise<Redis | null> {
  const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
  if (process.env.REDIS_ENABLED === 'false') {
    return null;
  }

  const client = new Redis(url, {
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });

  try {
    await client.ping();
    redis = client;
    client.on('error', (err) => {
      console.warn('Redis error:', err.message);
    });
    console.info(`Redis connected (${url})`);
    return client;
  } catch (error) {
    console.warn('Redis unavailable — event mode will error until Redis is running:', error);
    client.disconnect();
    return null;
  }
}

export async function getCachedList(): Promise<BlogPostSummary[] | null> {
  if (!redis) return null;
  const raw = await redis.get(CACHE_LIST_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as BlogPostSummary[];
}

export async function setCachedList(posts: BlogPostSummary[]): Promise<void> {
  if (!redis) return;
  await redis.set(CACHE_LIST_KEY, JSON.stringify(posts));
}

export async function getCachedPost(slug: string): Promise<BlogPost | null> {
  if (!redis) return null;
  const raw = await redis.get(cachePostKey(slug));
  if (!raw) return null;
  return JSON.parse(raw) as BlogPost;
}

export async function setCachedPost(slug: string, post: BlogPost): Promise<void> {
  if (!redis) return;
  await redis.set(cachePostKey(slug), JSON.stringify(post));
}

export async function deleteCachedPost(slug: string): Promise<void> {
  if (!redis) return;
  await redis.del(cachePostKey(slug));
}

export async function deleteCachedList(): Promise<void> {
  if (!redis) return;
  await redis.del(CACHE_LIST_KEY);
}

export async function getCachedGallery(): Promise<GallerySection[] | null> {
  if (!redis) return null;
  const raw = await redis.get(CACHE_GALLERY_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as GallerySection[];
}

export async function setCachedGallery(galleries: GallerySection[]): Promise<void> {
  if (!redis) return;
  await redis.set(CACHE_GALLERY_KEY, JSON.stringify(galleries));
}

export async function getCachedHero(): Promise<import('blog-types').HeroSection | null> {
  if (!redis) return null;
  const raw = await redis.get(CACHE_HERO_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as import('blog-types').HeroSection;
}

export async function setCachedHero(hero: import('blog-types').HeroSection | null): Promise<void> {
  if (!redis) return;
  if (hero === null) {
    await redis.del(CACHE_HERO_KEY);
    return;
  }
  await redis.set(CACHE_HERO_KEY, JSON.stringify(hero));
}

export async function deleteCachedHero(): Promise<void> {
  if (!redis) return;
  await redis.del(CACHE_HERO_KEY);
}

export async function deleteCachedGallery(): Promise<void> {
  if (!redis) return;
  await redis.del(CACHE_GALLERY_KEY);
}
