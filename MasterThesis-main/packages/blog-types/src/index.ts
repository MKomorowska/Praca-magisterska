export type IntegrationMode = 'direct' | 'gateway' | 'bff' | 'event';

export const INTEGRATION_MODES: IntegrationMode[] = [
  'direct',
  'gateway',
  'bff',
  'event',
];

export const BLOG_FOLDER = 'blog';
export const GALLERY_FOLDER = 'gallery';
export const HERO_FOLDER = 'hero';

export function blogStoryPath(slug: string): string {
  return `${BLOG_FOLDER}/${slug}`;
}

export function galleryFolderPrefix(): string {
  return `${GALLERY_FOLDER}/`;
}

export function heroFolderPrefix(): string {
  return `${HERO_FOLDER}/`;
}

export type BlogPostSummary = {
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string | null;
  publishedAt: string;
  author: string | null;
};

export type BlogPost = BlogPostSummary & {
  body: unknown;
};

export type GalleryPhoto = {
  filename: string;
  alt: string;
};

export type GallerySection = {
  slug: string;
  title: string;
  excerpt: string;
  photos: GalleryPhoto[];
};

export type StoryblokAsset = {
  filename?: string;
  alt?: string;
};

export type StoryblokBlogPostContent = {
  component?: string;
  title?: string;
  excerpt?: string;
  cover?: StoryblokAsset;
  body?: unknown;
  author?: string;
  published_at?: string;
};

export type StoryblokGalleryContent = {
  component?: string;
  title?: string;
  excerpt?: string;
  photos?: StoryblokAsset[];
};

export type StoryblokHeroContent = {
  component?: string;
  intro?: string;
  header?: string;
  excerpt?: string;
  image?: StoryblokAsset;
  photo?: StoryblokAsset;
};

export type StoryblokHeroStory = {
  slug: string;
  full_slug: string;
  content: StoryblokHeroContent;
};

export type HeroSection = {
  slug: string;
  intro: string;
  header: string;
  excerpt: string;
  image: {
    filename: string;
    alt?: string;
  } | null;
};

export type StoryblokStory = {
  slug: string;
  full_slug: string;
  content: StoryblokBlogPostContent;
};

export type StoryblokGalleryStory = {
  slug: string;
  full_slug: string;
  content: StoryblokGalleryContent;
};

export function mapStoryToBlogPostSummary(story: StoryblokStory): BlogPostSummary {
  const c = story.content;
  return {
    slug: story.slug,
    title: c.title ?? story.slug,
    excerpt: c.excerpt ?? '',
    coverUrl: c.cover?.filename ?? null,
    publishedAt: c.published_at ?? '',
    author: c.author ?? null,
  };
}

export function mapStoryToBlogPost(story: StoryblokStory): BlogPost {
  return {
    ...mapStoryToBlogPostSummary(story),
    body: story.content.body ?? null,
  };
}

export function mapStoryToGallerySection(story: StoryblokGalleryStory): GallerySection {
  const c = story.content;
  return {
    slug: story.slug,
    title: c.title ?? 'Gallery',
    excerpt: c.excerpt ?? '',
    photos: (c.photos ?? [])
      .map((photo) => {
        if (!photo.filename) {
          return null;
        }

        return {
          filename: photo.filename,
          alt: photo.alt ?? c.title ?? 'Gallery image',
        };
      })
      .filter((photo): photo is GalleryPhoto => photo !== null),
  };
}

export function mapStoriesToGallerySections(stories: StoryblokGalleryStory[]): GallerySection[] {
  return stories.map(mapStoryToGallerySection);
}

export function mapStoryToHeroSection(story: StoryblokHeroStory): HeroSection {
  const c = story.content;
  return {
    slug: story.slug,
    intro: c.intro ?? '',
    header: c.header ?? '',
    excerpt: c.excerpt ?? '',
    image: (c.image?.filename
      ? { filename: c.image.filename, alt: c.image.alt }
      : c.photo?.filename
        ? { filename: c.photo.filename, alt: c.photo.alt }
        : null),
  };
}

type HeroStoryFetcher = {
  fetchStories: (startsWith: string) => Promise<StoryblokHeroStory[]>;
  fetchStory: (slug: string) => Promise<StoryblokHeroStory | null>;
};

export async function fetchHeroSection(deps: HeroStoryFetcher): Promise<HeroSection | null> {
  const folderStories = await deps.fetchStories(heroFolderPrefix());
  const folderHero = folderStories[0];
  if (folderHero) {
    return mapStoryToHeroSection(folderHero);
  }

  const rootStory = await deps.fetchStory(HERO_FOLDER);
  return rootStory ? mapStoryToHeroSection(rootStory) : null;
}
