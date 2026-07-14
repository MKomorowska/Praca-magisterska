import type { BlogPostSummary } from 'blog-types';
import {
  fetchBlogPost,
  fetchBlogPostSummaries,
  fetchGallery,
  fetchHero,
  fetchSpaceCacheVersion,
} from '../storyblok.js';
import {
  deleteCachedList,
  deleteCachedPost,
  setCachedGallery,
  setCachedList,
  setCachedPost,
  setCachedHero,
} from './redis.js';

const WEBHOOK_REFRESH_DELAY_MS = 1500;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function refreshAfterPublishDelay(refresh: (cv: number) => Promise<void>): Promise<void> {
  await refresh(await fetchSpaceCacheVersion());
  await delay(WEBHOOK_REFRESH_DELAY_MS);
  await refresh(await fetchSpaceCacheVersion());
}

export async function refreshBlogPostAfterWebhook(slug: string): Promise<void> {
  await deleteCachedPost(slug);
  await deleteCachedList();

  await refreshAfterPublishDelay(async (cv) => {
    const post = await fetchBlogPost(slug, cv);
    if (post) {
      await setCachedPost(slug, post);
    }
    const summaries = await fetchBlogPostSummaries(cv);
    await setCachedList(summaries);
  });
}

export async function refreshListAfterWebhook(): Promise<void> {
  await refreshAfterPublishDelay(async (cv) => {
    const summaries = await fetchBlogPostSummaries(cv);
    await setCachedList(summaries);
  });
}

export async function refreshGalleryAfterWebhook(): Promise<void> {
  await refreshAfterPublishDelay(async (cv) => {
    const galleries = await fetchGallery(cv);
    await setCachedGallery(galleries);
  });
}

export async function refreshHeroAfterWebhook(): Promise<void> {
  await refreshAfterPublishDelay(async (cv) => {
    const hero = await fetchHero(cv);
    await setCachedHero(hero);
  });
}

export async function warmCache(): Promise<{ posts: number; galleries: number; hero: number }> {
  const summaries = await fetchBlogPostSummaries();
  await setCachedList(summaries);
  const galleries = await fetchGallery();
  await setCachedGallery(galleries);
  const hero = await fetchHero();
  await setCachedHero(hero);

  for (const summary of summaries) {
    const post = await fetchBlogPost(summary.slug);
    if (post) {
      await setCachedPost(summary.slug, post);
    }
  }

  return { posts: summaries.length, galleries: galleries.length, hero: hero ? 1 : 0 };
}

export async function refreshListCache(cv?: number): Promise<BlogPostSummary[]> {
  const summaries = await fetchBlogPostSummaries(cv);
  await setCachedList(summaries);
  return summaries;
}

export async function refreshGalleryCache(cv?: number) {
  const galleries = await fetchGallery(cv);
  await setCachedGallery(galleries);
  return galleries;
}

export async function refreshHeroCache(cv?: number) {
  const hero = await fetchHero(cv);
  await setCachedHero(hero);
  return hero;
}
