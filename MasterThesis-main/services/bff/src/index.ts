import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { connectRedis, getRedis } from './cache/redis.js';
import { warmCache } from './cache/warmup.js';
import { adminRouter } from './routes/admin.js';
import { blogRouter } from './routes/blog.js';
import { webhooksRouter } from './routes/webhooks.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../../.env') });

const PORT = Number(process.env.BFF_PORT ?? 3002);
const STORYBLOK_TOKEN = process.env.STORYBLOK_TOKEN;
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';

if (!STORYBLOK_TOKEN) {
  console.error('Missing STORYBLOK_TOKEN. Copy it from Storyblok → Settings → Access tokens.');
  process.exit(1);
}

const app = express();

app.set('etag', false);

app.use(
  cors({
    origin: CORS_ORIGIN,
  }),
);

app.use('/api/blog', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'bff',
    redis: getRedis() ? 'connected' : 'disconnected',
  });
});

app.use((req, res, next) => {
  const started = Date.now();
  const integration = req.get('X-Integration-Mode') ?? 'bff';
  res.on('finish', () => {
    console.info(
      JSON.stringify({
        integration,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Date.now() - started,
      }),
    );
  });
  next();
});

app.use('/api/blog', blogRouter);
app.use('/webhooks', webhooksRouter);
app.use('/api/admin', adminRouter);

app.use(
  (
    error: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  },
);

async function start() {
  await connectRedis();
  if (getRedis()) {
    try {
      const result = await warmCache();
      console.info(`Cache warmed: ${result.posts} posts, ${result.galleries} galleries`);
    } catch (error) {
      console.warn('Cache warm-up failed:', error);
    }
  }

  app.listen(PORT, () => {
    console.info(`BFF listening on http://localhost:${PORT}`);
    console.info(`Blog API: GET /api/blog/posts (header X-Integration-Mode: event for cache)`);
    console.info(`Webhooks: POST /webhooks/storyblok`);
    console.info(`Admin: POST /api/admin/revalidate`);
    console.info(`Live updates: GET /api/admin/content-events (SSE)`);
    console.info(`SSG rebuild: ${process.env.SSG_REBUILD_ENABLED === 'true' ? 'enabled' : 'disabled'}`);
  });
}

start();
