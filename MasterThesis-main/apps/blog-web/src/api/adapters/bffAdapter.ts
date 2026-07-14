import type { BlogPost, BlogPostSummary, GallerySection } from 'blog-types';
import type { BlogRepository } from '../blogRepository';
import { bffFetch } from './bffFetch';

export function createBffAdapter(): BlogRepository {
  return {
    async listPosts() {
      const data = await bffFetch<{ posts: BlogPostSummary[] }>(
        '/api/blog/posts',
        'bff',
      );
      return data.posts;
    },

    async getPost(slug: string) {
      const data = await bffFetch<{ post: BlogPost }>(
        `/api/blog/posts/${slug}`,
        'bff',
      );
      return data.post;
    },

    async getGallery() {
      const data = await bffFetch<{ galleries: GallerySection[] }>(
        '/api/blog/gallery',
        'bff',
      );
      return data.galleries;
    },

    async getHero() {
      const data = await bffFetch<{ hero: import('blog-types').HeroSection | null }>(
        '/api/blog/hero',
        'bff',
      );
      return data.hero;
    },
  };
}
