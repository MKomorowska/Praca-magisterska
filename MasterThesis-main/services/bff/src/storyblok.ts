import {
  blogStoryPath,
  fetchHeroSection,
  galleryFolderPrefix,
  mapStoryToBlogPost,
  mapStoryToBlogPostSummary,
  mapStoriesToGallerySections,
  type GallerySection,
  type BlogPost,
  type BlogPostSummary,
  type StoryblokGalleryStory,
  type StoryblokHeroStory,
  type StoryblokStory,
} from 'blog-types';
import StoryblokClient from 'storyblok-js-client';

let client: StoryblokClient | null = null;

function getVersion(): 'draft' | 'published' {
  return process.env.STORYBLOK_VERSION === 'published' ? 'published' : 'draft';
}

function getClient(): StoryblokClient {
  if (!client) {
    const token = process.env.STORYBLOK_TOKEN;
    if (!token) {
      throw new Error('Missing STORYBLOK_TOKEN');
    }
    client = new StoryblokClient({ accessToken: token });
  }
  return client;
}

function withCacheVersion(params: Record<string, unknown>, cv?: number): Record<string, unknown> {
  if (cv !== undefined) {
    return { ...params, cv };
  }
  return params;
}

export async function fetchSpaceCacheVersion(): Promise<number> {
  const { data } = await getClient().get('cdn/spaces/me');
  const space = data.space as { version?: number } | undefined;
  return space?.version ?? Date.now();
}

export async function fetchBlogPostSummaries(cv?: number): Promise<BlogPostSummary[]> {
  const { data } = await getClient().get(
    'cdn/stories',
    withCacheVersion(
      {
        starts_with: 'blog/',
        content_type: 'blog_post',
        version: getVersion(),
        sort_by: 'content.published_at:desc',
      },
      cv,
    ),
  );
  const stories = (data.stories ?? []) as StoryblokStory[];
  return stories.map(mapStoryToBlogPostSummary);
}

export async function fetchBlogPost(slug: string, cv?: number): Promise<BlogPost | null> {
  try {
    const { data } = await getClient().get(
      `cdn/stories/${blogStoryPath(slug)}`,
      withCacheVersion({ version: getVersion() }, cv),
    );
    return mapStoryToBlogPost(data.story as StoryblokStory);
  } catch (error: unknown) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 404) {
      return null;
    }
    throw error;
  }
}

export async function fetchGallery(cv?: number): Promise<GallerySection[]> {
  const { data } = await getClient().get(
    'cdn/stories',
    withCacheVersion(
      {
        starts_with: galleryFolderPrefix(),
        content_type: 'gallery',
        version: getVersion(),
      },
      cv,
    ),
  );
  return mapStoriesToGallerySections((data.stories ?? []) as StoryblokGalleryStory[]);
}

export async function fetchHero(cv?: number): Promise<import('blog-types').HeroSection | null> {
  const client = getClient();
  const version = getVersion();

  return fetchHeroSection({
    async fetchStories(startsWith) {
      const { data } = await client.get(
        'cdn/stories',
        withCacheVersion(
          {
            starts_with: startsWith,
            version,
            per_page: 1,
          },
          cv,
        ),
      );
      return (data.stories ?? []) as StoryblokHeroStory[];
    },
    async fetchStory(slug) {
      try {
        const { data } = await client.get(
          `cdn/stories/${slug}`,
          withCacheVersion({ version }, cv),
        );
        return (data.story ?? null) as StoryblokHeroStory | null;
      } catch (error: unknown) {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
          return null;
        }
        throw error;
      }
    },
  });
}
