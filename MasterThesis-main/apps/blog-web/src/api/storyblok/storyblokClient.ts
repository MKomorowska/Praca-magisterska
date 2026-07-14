import StoryblokClient from 'storyblok-js-client';
import { getStoryblokVersion } from './config';

export type StoryblokClientOptions = {
  bustCdnCache?: boolean;
};

export function createStoryblokClient(options: StoryblokClientOptions = {}): StoryblokClient {
  const token = import.meta.env.VITE_STORYBLOK_DELIVERY_API_TOKEN;
  if (!token) {
    throw new Error(
      'Missing VITE_STORYBLOK_DELIVERY_API_TOKEN. Set it in .env and rebuild blog-web (Docker: docker compose build blog-web).',
    );
  }

  return new StoryblokClient({
    accessToken: token,
    cache: options.bustCdnCache
      ? { type: 'none', clear: 'auto', cv: 'manual' }
      : { clear: 'auto' },
  });
}

export async function fetchStoryblokCacheVersion(client: StoryblokClient): Promise<number> {
  const { data } = await client.get('cdn/spaces/me');
  const space = data.space as { version?: number } | undefined;
  return space?.version ?? Date.now();
}

export async function withCdnCacheVersion(
  client: StoryblokClient,
  params: Record<string, unknown>,
  bustCdnCache: boolean,
): Promise<Record<string, unknown>> {
  const base = { ...params, version: getStoryblokVersion() };
  if (!bustCdnCache) {
    return base;
  }
  const cv = await fetchStoryblokCacheVersion(client);
  return { ...base, cv };
}
