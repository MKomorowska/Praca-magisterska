import { Router } from 'express';
import { bumpContentRevision, getContentRevision, subscribeContentEvents } from '../contentEvents.js';
import { getRedis } from '../cache/redis.js';
import { warmCache } from '../cache/warmup.js';

export const adminRouter = Router();

adminRouter.get('/content-events', (req, res) => {
  subscribeContentEvents(req, res);
});

adminRouter.get('/content-revision', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ revision: getContentRevision() });
});

adminRouter.post('/revalidate', async (_req, res, next) => {
  try {
    if (!getRedis()) {
      res.status(503).json({ error: 'Redis not available' });
      return;
    }
    const result = await warmCache();
    bumpContentRevision();
    res.json({ ok: true, ...result });
  } catch (error) {
    next(error);
  }
});
