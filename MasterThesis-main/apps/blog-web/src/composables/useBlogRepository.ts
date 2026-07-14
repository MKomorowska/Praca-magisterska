import type { IntegrationMode } from 'blog-types';
import { INTEGRATION_MODES } from 'blog-types';
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { createBlogRepository } from '@/api/createBlogRepository';
import { getIntegrationMode, setIntegrationMode } from '@/api/integrationMode';
import { blogListPath, blogPostPath } from '@/router/routes';

function parseIntegrationParam(value: unknown): IntegrationMode | undefined {
  if (
    typeof value === 'string' &&
    INTEGRATION_MODES.includes(value as IntegrationMode)
  ) {
    return value as IntegrationMode;
  }
  return undefined;
}

export function useIntegrationMode() {
  const route = useRoute();
  const router = useRouter();

  const integrationMode = computed(
    () => parseIntegrationParam(route.params.integration) ?? getIntegrationMode(),
  );

  function updateMode(next: IntegrationMode) {
    setIntegrationMode(next);

    const renderStrategy = String(route.params.renderStrategy ?? 'csr');

    if (renderStrategy === 'ssg') {
      const path = route.params.slug
        ? blogPostPath('ssg', String(route.params.slug), next)
        : blogListPath('ssg', next);
      window.location.assign(path);
      return;
    }

    const params: Record<string, string> = {
      renderStrategy,
      integration: next,
    };

    if (route.params.slug) {
      params.slug = String(route.params.slug);
    }

    void router.push({
      name: route.name ?? (route.params.slug ? 'blog-post' : 'blog-list'),
      params,
    });
  }

  return { integrationMode, updateMode };
}

export function useBlogRepository() {
  const { integrationMode } = useIntegrationMode();

  const repository = computed(() =>
    createBlogRepository(integrationMode.value),
  );

  return { repository, integrationMode };
}
