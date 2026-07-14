import type { BlogPost, BlogPostSummary, GallerySection } from 'blog-types';

export type BlogRepository = {
  listPosts(): Promise<BlogPostSummary[]>;
  getPost(slug: string): Promise<BlogPost>;
  getGallery(): Promise<GallerySection[]>;
  getHero(): Promise<import('blog-types').HeroSection | null>;
};
