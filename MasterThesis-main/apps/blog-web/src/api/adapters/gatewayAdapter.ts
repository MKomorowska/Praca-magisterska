import {
  blogStoryPath,
  fetchHeroSection,
  galleryFolderPrefix,
  mapStoryToBlogPost,
  mapStoryToBlogPostSummary,
  mapStoriesToGallerySections,
  type StoryblokGalleryStory,
  type StoryblokHeroStory,
  type StoryblokStory,
} from 'blog-types';
import type { BlogRepository } from '../blogRepository';
import {
  buildApiUrl,
  getApiGatewayBaseUrl,
  getStoryblokVersion,
} from '../storyblok/config';

async function gatewayFetch<T>(path: string, params: Record<string, string>): Promise<T> {
  const base = getApiGatewayBaseUrl();
  const version = getStoryblokVersion();
  const url = buildApiUrl(base, `/cdn/${path}`, { version, ...params });

  const started = performance.now();
  const response = await fetch(url);
  const durationMs = Math.round(performance.now() - started);

  console.info(
    JSON.stringify({
      integration: 'gateway',
      endpoint: url,
      status: response.status,
      durationMs,
    }),
  );

  if (!response.ok) {
    throw new Error(`Gateway request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export function createGatewayAdapter(): BlogRepository {
  return {
    async listPosts() {
      const data = await gatewayFetch<{ stories: StoryblokStory[] }>('stories', {
        starts_with: 'blog/',
        content_type: 'blog_post',
        sort_by: 'content.published_at:desc',
      });
      return (data.stories ?? []).map(mapStoryToBlogPostSummary);
    },

    async getPost(slug: string) {
      const data = await gatewayFetch<{ story: StoryblokStory }>(
        `stories/${blogStoryPath(slug)}`,
        {},
      );
      return mapStoryToBlogPost(data.story);
    },

    async getGallery() {
      const data = await gatewayFetch<{ stories: StoryblokGalleryStory[] }>('stories', {
        starts_with: galleryFolderPrefix(),
        content_type: 'gallery',
      });
      return mapStoriesToGallerySections(data.stories ?? []);
    },

    async getHero() {
      return fetchHeroSection({
        async fetchStories(startsWith) {
          const data = await gatewayFetch<{ stories: StoryblokHeroStory[] }>('stories', {
            starts_with: startsWith,
            per_page: '1',
          });
          return data.stories ?? [];
        },
        async fetchStory(slug) {
          try {
            const data = await gatewayFetch<{ story: StoryblokHeroStory }>(`stories/${slug}`, {});
            return data.story ?? null;
          } catch {
            return null;
          }
        },
      });
    },
  };
}
