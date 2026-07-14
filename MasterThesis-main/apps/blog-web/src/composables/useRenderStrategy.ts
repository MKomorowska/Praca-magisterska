import { computed } from 'vue';
import { useRoute } from 'vue-router';
import type { RenderStrategy } from '@/router/routes';
import { useIntegrationMode } from '@/composables/useBlogRepository';

export function useRenderStrategy() {
  const route = useRoute();
  const { integrationMode } = useIntegrationMode();

  const strategy = computed(
    () =>
      (route.params.renderStrategy === 'ssg' ? 'ssg' : 'csr') satisfies RenderStrategy,
  );

  const blogListRoute = computed(() => ({
    name: 'blog-list' as const,
    params: {
      renderStrategy: strategy.value,
      integration: integrationMode.value,
    },
  }));

  function blogPostRoute(slug: string) {
    return {
      name: 'blog-post' as const,
      params: {
        renderStrategy: strategy.value,
        integration: integrationMode.value,
        slug,
      },
    };
  }

  function blogListRouteForStrategy(nextStrategy: RenderStrategy) {
    return {
      name: 'blog-list' as const,
      params: {
        renderStrategy: nextStrategy,
        integration: integrationMode.value,
      },
    };
  }

  return {
    strategy,
    blogListRoute,
    blogPostRoute,
    blogListRouteForStrategy,
  };
}
