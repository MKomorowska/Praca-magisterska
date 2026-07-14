import { ViteSSG } from 'vite-ssg';
import { StoryblokVue, apiPlugin } from '@storyblok/vue';
import App from './App.vue';
import { createBuildTimeRepository } from './api/buildTimeRepository';
import Feature from './components/Feature.vue';
import Grid from './components/Grid.vue';
import Page from './components/Page.vue';
import Teaser from './components/Teaser.vue';
import { INTEGRATION_MODES, type IntegrationMode } from 'blog-types';
import { blogListPath, blogPostPath, routes } from './router/routes';
import { takePendingPageState } from './ssg/pageState';

export const createApp = ViteSSG(
  App,
  { routes },
  ({ app, router, onSSRAppRendered, initialState }) => {
    app.use(StoryblokVue, {
      accessToken: import.meta.env.VITE_STORYBLOK_DELIVERY_API_TOKEN,
      use: [apiPlugin],
    });

    app.component('Page', Page);
    app.component('Teaser', Teaser);
    app.component('Grid', Grid);
    app.component('Feature', Feature);

    if (import.meta.env.SSR) {
      onSSRAppRendered(() => {
        Object.assign(initialState, takePendingPageState());
      });
    }
  },
);

function ssgBuildIntegrations(): IntegrationMode[] {
  const all =
    import.meta.env.VITE_SSG_BUILD_ALL_INTEGRATIONS === '1' ||
    import.meta.env.VITE_SSG_BUILD_ALL_INTEGRATIONS === 'true';
  return all ? [...INTEGRATION_MODES] : ['direct'];
}

export async function includedRoutes() {
  const version = import.meta.env.VITE_STORYBLOK_VERSION ?? 'draft';
  const integrations = ssgBuildIntegrations();
  console.info(
    `[vite-ssg] Pre-rendering SSG routes (Storyblok version=${version}, integrations=${integrations.join(', ')})`,
  );

  if (!import.meta.env.VITE_STORYBLOK_DELIVERY_API_TOKEN) {
    console.warn(
      '[vite-ssg] Missing VITE_STORYBLOK_DELIVERY_API_TOKEN — pre-rendering SSG blog list only.',
    );
    return integrations.map((mode) => blogListPath('ssg', mode));
  }

  try {
    const repository = createBuildTimeRepository();
    const posts = await repository.listPosts();
    const routes: string[] = [];
    for (const mode of integrations) {
      routes.push(blogListPath('ssg', mode));
      routes.push(...posts.map((p) => blogPostPath('ssg', p.slug, mode)));
    }
    console.info(`[vite-ssg] ${routes.length} SSG routes (${integrations.length} integrations × ${posts.length + 1} pages)`);
    return routes;
  } catch (error) {
    console.warn('[vite-ssg] Failed to fetch posts for SSG routes:', error);
    return integrations.map((mode) => blogListPath('ssg', mode));
  }
}
