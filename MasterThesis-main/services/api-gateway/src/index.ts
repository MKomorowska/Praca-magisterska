import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../../.env') });

const PORT = Number(process.env.GATEWAY_PORT ?? 3001);
const STORYBLOK_TOKEN = process.env.STORYBLOK_TOKEN;
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';

if (!STORYBLOK_TOKEN) {
  console.error('Missing STORYBLOK_TOKEN. Copy it from Storyblok → Settings → Access tokens.');
  process.exit(1);
}

const app = express();

app.use(
  cors({
    origin: CORS_ORIGIN,
  }),
);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'api-gateway' });
});

app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => {
    console.info(
      JSON.stringify({
        integration: 'gateway',
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Date.now() - started,
      }),
    );
  });
  next();
});

app.use(
  '/cdn',
  createProxyMiddleware({
    target: 'https://api.storyblok.com',
    changeOrigin: true,
    pathRewrite: (path) => {
      const segment = path.startsWith('/cdn') ? path : `/cdn${path}`;
      return `/v2${segment}`;
    },
    on: {
      proxyReq(proxyReq) {
        const url = new URL(proxyReq.path ?? '/', 'https://api.storyblok.com');
        if (!url.searchParams.has('token')) {
          url.searchParams.set('token', STORYBLOK_TOKEN);
        }
        proxyReq.path = url.pathname + url.search;
      },
    },
  }),
);

app.listen(PORT, () => {
  console.info(`API Gateway listening on http://localhost:${PORT}`);
  console.info(`Proxying /cdn/* → Storyblok CDN (token injected server-side)`);
});
