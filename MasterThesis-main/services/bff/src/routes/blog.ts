import { Router } from 'express';
import {
  deleteCachedGallery,
  deleteCachedHero,
  deleteCachedPost,
  getCachedList,
  getCachedGallery,
  getCachedHero,
  getCachedPost,
  getRedis,
  setCachedPost,
} from '../cache/redis.js';
import { refreshGalleryCache, refreshListCache, refreshHeroCache } from '../cache/warmup.js';
import { getDataMode, logCacheResult } from '../middleware/integrationMode.js';
import { fetchBlogPost, fetchBlogPostSummaries } from '../storyblok.js';

export const blogRouter = Router();

blogRouter.get('/posts', async (req, res, next) => {
  try {
    const mode = getDataMode(req);

    if (mode === 'event') {
      if (!getRedis()) {
        res.status(503).json({
          error: 'Redis not available. Start Redis (docker compose up redis -d).',
        });
        return;
      }

      const cached = await getCachedList();
      if (cached) {
        logCacheResult(mode, '/api/blog/posts', 'HIT');
        res.json({ posts: cached });
        return;
      }

      logCacheResult(mode, '/api/blog/posts', 'MISS');
      const posts = await refreshListCache();
      res.json({ posts });
      return;
    }

    const posts = await fetchBlogPostSummaries();
    res.json({ posts });
  } catch (error) {
    next(error);
  }
});

blogRouter.get('/posts/:slug', async (req, res, next) => {
  try {
    const slug = req.params.slug;
    if (!slug) {
      res.status(400).json({ error: 'Missing slug' });
      return;
    }

    const mode = getDataMode(req);

    if (mode === 'event') {
      if (!getRedis()) {
        res.status(503).json({
          error: 'Redis not available. Start Redis (docker compose up redis -d).',
        });
        return;
      }

      const cached = await getCachedPost(slug);
      if (cached) {
        logCacheResult(mode, `/api/blog/posts/${slug}`, 'HIT');
        res.json({ post: cached });
        return;
      }

      logCacheResult(mode, `/api/blog/posts/${slug}`, 'MISS');
      const post = await fetchBlogPost(slug);
      if (!post) {
        res.status(404).json({ error: 'Post not found' });
        return;
      }
      await setCachedPost(slug, post);
      res.json({ post });
      return;
    }

    const post = await fetchBlogPost(slug);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    res.json({ post });
  } catch (error) {
    next(error);
  }
});

blogRouter.get('/gallery', async (req, res, next) => {
  try {
    const mode = getDataMode(req);

    if (mode === 'event') {
      if (!getRedis()) {
        res.status(503).json({
          error: 'Redis not available. Start Redis (docker compose up redis -d).',
        });
        return;
      }

      const cached = await getCachedGallery();
      if (cached) {
        logCacheResult(mode, '/api/blog/gallery', 'HIT');
        res.json({ galleries: cached });
        return;
      }

      logCacheResult(mode, '/api/blog/gallery', 'MISS');
      const galleries = await refreshGalleryCache();
      res.json({ galleries });
      return;
    }

    const galleries = await refreshGalleryCache();
    res.json({ galleries });
  } catch (error) {
    next(error);
  }
});

blogRouter.get('/hero', async (req, res, next) => {
  try {
    const mode = getDataMode(req);

    if (mode === 'event') {
      if (!getRedis()) {
        res.status(503).json({
          error: 'Redis not available. Start Redis (docker compose up redis -d).',
        });
        return;
      }

      const cached = await getCachedHero();
      if (cached) {
        logCacheResult(mode, '/api/blog/hero', 'HIT');
        res.json({ hero: cached });
        return;
      }

      logCacheResult(mode, '/api/blog/hero', 'MISS');
      const hero = await refreshHeroCache();
      res.json({ hero });
      return;
    }

    const hero = await refreshHeroCache();
    res.json({ hero });
  } catch (error) {
    next(error);
  }
});
