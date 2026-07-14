import type { IntegrationMode } from 'blog-types';
import type { RouteRecordRaw } from 'vue-router';
import { getIntegrationMode } from '@/api/integrationMode';
import BlogListView from '@/views/BlogListView.vue';
import BlogPostView from '@/views/BlogPostView.vue';

export type RenderStrategy = 'csr' | 'ssg';

export const SSG_BUILD_INTEGRATION: IntegrationMode = 'direct';

export function blogListPath(
  renderStrategy: RenderStrategy,
  integration: IntegrationMode = getIntegrationMode(),
): string {
  return `/${renderStrategy}/${integration}/blog`;
}

export function blogPostPath(
  renderStrategy: RenderStrategy,
  slug: string,
  integration: IntegrationMode = getIntegrationMode(),
): string {
  return `/${renderStrategy}/${integration}/blog/${slug}`;
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/:renderStrategy(csr|ssg)/:integration(direct|gateway|bff|event)/blog',
    name: 'blog-list',
    component: BlogListView,
  },
  {
    path: '/:renderStrategy(csr|ssg)/:integration(direct|gateway|bff|event)/blog/:slug',
    name: 'blog-post',
    component: BlogPostView,
  },
  {
    path: '/csr/blog',
    redirect: () => blogListPath('csr'),
  },
  {
    path: '/ssg/blog',
    redirect: () => blogListPath('ssg', getIntegrationMode()),
  },
  {
    path: '/csr/blog/:slug',
    redirect: (to) => blogPostPath('csr', String(to.params.slug)),
  },
  {
    path: '/ssg/blog/:slug',
    redirect: (to) =>
      blogPostPath('ssg', String(to.params.slug), getIntegrationMode()),
  },
  {
    path: '/blog/:slug',
    redirect: (to) => blogPostPath('csr', String(to.params.slug)),
  },
  { path: '/blog', redirect: () => blogListPath('csr') },
  { path: '/', redirect: () => blogListPath('csr') },
];
