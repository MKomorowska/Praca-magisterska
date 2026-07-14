import type { BlogPost, BlogPostSummary, GallerySection, HeroSection } from 'blog-types';

export type BlogListPageState = {
  posts: BlogPostSummary[];
  galleries: GallerySection[];
  hero: HeroSection | null;
};

export type BlogPostPageState = {
  post: BlogPost | null;
};
