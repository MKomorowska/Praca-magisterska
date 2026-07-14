import { createHmac, timingSafeEqual } from 'node:crypto';
import { Router, raw, type Response } from 'express';
import { BLOG_FOLDER } from 'blog-types';
import {
  deleteCachedGallery,
  deleteCachedHero,
  deleteCachedPost,
  getRedis,
} from '../cache/redis.js';
import {
  refreshBlogPostAfterWebhook,
  refreshGalleryAfterWebhook,
  refreshHeroAfterWebhook,
  refreshListAfterWebhook,
} from '../cache/warmup.js';
import { publishContentChange } from '../publishContentChange.js';

type StoryblokWebhookBody = {
  action?: string;
  full_slug?: string;
  story_id?: number;
};

export const webhooksRouter = Router();

function slugFromFullSlug(fullSlug: string): string | null {
  const prefix = `${BLOG_FOLDER}/`;
  if (!fullSlug.startsWith(prefix)) {
    return null;
  }
  return fullSlug.slice(prefix.length);
}

function isGalleryStory(fullSlug: string): boolean {
  return fullSlug.startsWith('gallery/');
}

function isHeroStory(fullSlug: string): boolean {
  return fullSlug === 'hero' || fullSlug.startsWith('hero/');
}

function normalizeAction(action: string): string {
  return action.startsWith('story.') ? action.slice('story.'.length) : action;
}

async function finishContentWebhook(
  res: Response,
  action: string,
  fullSlug: string,
  storyId: number | undefined,
  body: Record<string, unknown>,
): Promise<void> {
  await publishContentChange({ action, fullSlug, storyId });
  res.json({ ok: true, ...body });
}

function verifySignature(body: Buffer, signature: string | undefined): boolean {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) {
    console.warn('WEBHOOK_SECRET not set — skipping signature verification');
    return true;
  }
  if (!signature) {
    return false;
  }
  const expected = createHmac('sha1', secret).update(body).digest('hex');
  const normalized = signature.replace(/^sha1=/, '');
  if (normalized.length !== expected.length) {
    return false;
  }
  try {
    return timingSafeEqual(Buffer.from(normalized), Buffer.from(expected));
  } catch {
    return false;
  }
}

webhooksRouter.post(
  '/storyblok',
  raw({ type: 'application/json' }),
  async (req, res) => {
    const signature = req.get('webhook-signature');
    const rawBody = req.body as Buffer;

    if (!verifySignature(rawBody, signature)) {
      res.status(401).json({ error: 'Invalid webhook signature' });
      return;
    }

    let payload: StoryblokWebhookBody;
    try {
      payload = JSON.parse(rawBody.toString('utf8')) as StoryblokWebhookBody;
    } catch {
      res.status(400).json({ error: 'Invalid JSON' });
      return;
    }

    if (!getRedis()) {
      res.status(503).json({
        error: 'Redis not available. Start Redis (docker compose up redis -d).',
      });
      return;
    }

    const action = normalizeAction(payload.action ?? 'unknown');
    const fullSlug = payload.full_slug ?? '';
    const slug = slugFromFullSlug(fullSlug);

    console.info(
      JSON.stringify({
        integration: 'event',
        webhook: action,
        full_slug: fullSlug,
        story_id: payload.story_id,
      }),
    );

    if (isGalleryStory(fullSlug)) {
      if (action === 'published' || action === 'moved') {
        await refreshGalleryAfterWebhook();
      } else if (action === 'unpublished' || action === 'deleted') {
        await deleteCachedGallery();
      }

      await finishContentWebhook(res, action, fullSlug, payload.story_id, {
        action,
        slug: fullSlug,
      });
      return;
    }

    if (isHeroStory(fullSlug)) {
      if (action === 'published' || action === 'moved') {
        await refreshHeroAfterWebhook();
      } else if (action === 'unpublished' || action === 'deleted') {
        await deleteCachedHero();
      }

      await finishContentWebhook(res, action, fullSlug, payload.story_id, {
        action,
        slug: fullSlug,
      });
      return;
    }

    if (!slug) {
      res.json({ ok: true, skipped: 'not a blog post' });
      return;
    }

    if (action === 'published' || action === 'moved') {
      await refreshBlogPostAfterWebhook(slug);
    } else if (action === 'unpublished' || action === 'deleted') {
      await deleteCachedPost(slug);
      await refreshListAfterWebhook();
    }

    await finishContentWebhook(res, action, fullSlug, payload.story_id, { action, slug });
  },
);
