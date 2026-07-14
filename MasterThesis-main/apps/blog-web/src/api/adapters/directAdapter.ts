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
  createStoryblokClient,
  type StoryblokClientOptions,
  withCdnCacheVersion,
} from '../storyblok/storyblokClient';

export function createDirectAdapter(options: StoryblokClientOptions = {}): BlogRepository {
  const client = createStoryblokClient(options);
  const bustCdnCache = options.bustCdnCache ?? false;

  return {
    async listPosts() {
      const { data } = await client.get(
        'cdn/stories',
        await withCdnCacheVersion(
          client,
          {
            starts_with: 'blog/',
            content_type: 'blog_post',
            sort_by: 'content.published_at:desc',
          },
          bustCdnCache,
        ),
      );
      const stories = (data.stories ?? []) as StoryblokStory[];
      return stories.map(mapStoryToBlogPostSummary);
    },

    async getPost(slug: string) {
      const { data } = await client.get(
        `cdn/stories/${blogStoryPath(slug)}`,
        await withCdnCacheVersion(client, {}, bustCdnCache),
      );
      return mapStoryToBlogPost(data.story as StoryblokStory);
    },

    async getGallery() {
      const { data } = await client.get(
        'cdn/stories',
        await withCdnCacheVersion(
          client,
          {
            starts_with: galleryFolderPrefix(),
            content_type: 'gallery',
          },
          bustCdnCache,
        ),
      );
      return mapStoriesToGallerySections((data.stories ?? []) as StoryblokGalleryStory[]);
    },

    async getHero() {
      return fetchHeroSection({
        async fetchStories(startsWith) {
          const { data } = await client.get(
            'cdn/stories',
            await withCdnCacheVersion(
              client,
              {
                starts_with: startsWith,
                per_page: 1,
              },
              bustCdnCache,
            ),
          );
          return (data.stories ?? []) as StoryblokHeroStory[];
        },
        async fetchStory(slug) {
          try {
            const { data } = await client.get(
              `cdn/stories/${slug}`,
              await withCdnCacheVersion(client, {}, bustCdnCache),
            );
            return (data.story ?? null) as StoryblokHeroStory | null;
          } catch (err: unknown) {
            const status = (err as { response?: { status?: number } })?.response?.status;
            if (status === 404) {
              return null;
            }
            throw err;
          }
        },
      });
    },
  };
}
