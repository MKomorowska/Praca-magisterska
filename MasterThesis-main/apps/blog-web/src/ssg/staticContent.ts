import type { RenderStrategy } from '@/router/routes';

export function isSsgClient(strategy: RenderStrategy): boolean {
  return strategy === 'ssg' && !import.meta.env.SSR;
}

export const SSG_REBUILD_HINT =
  'SSG content is fixed at build time. Run `npm run build` (or wait for production ssg-rebuilder) to refresh static pages.';
