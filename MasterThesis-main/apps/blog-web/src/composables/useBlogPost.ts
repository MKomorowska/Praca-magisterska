import type { BlogPost } from 'blog-types';
import { onMounted, onServerPrefetch, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useBlogRepository, useIntegrationMode } from '@/composables/useBlogRepository';
import { useContentRefresh } from '@/composables/useContentRefresh';
import { useRenderStrategy } from '@/composables/useRenderStrategy';
import { readPageState, registerPageState, SSG_PAGE_STATE } from '@/ssg/pageState';
import { isSsgClient, SSG_REBUILD_HINT } from '@/ssg/staticContent';
import type { BlogPostPageState } from '@/ssg/types';

export function useBlogPost() {
  const route = useRoute();
  const post = ref<BlogPost | null>(null);
  const loading = ref(true);
  const error = ref<string | null>(null);

  const { repository } = useBlogRepository();
  const { integrationMode } = useIntegrationMode();
  const { strategy } = useRenderStrategy();

  function snapshotPageState(): BlogPostPageState {
    return {
      post: post.value,
    };
  }

  function applyPageState(state: BlogPostPageState) {
    post.value = state.post;
    loading.value = false;
    error.value = null;
  }

  const restoredPageState =
    !import.meta.env.SSR && strategy.value === 'ssg'
      ? readPageState<BlogPostPageState>(route.meta.state, SSG_PAGE_STATE.blogPost)
      : undefined;

  const hydratedFromSsg = restoredPageState !== undefined;
  const ssgClient = isSsgClient(strategy.value);

  if (hydratedFromSsg) {
    applyPageState(restoredPageState);
  } else if (ssgClient) {
    loading.value = false;
    error.value = SSG_REBUILD_HINT;
  }

  async function loadPost() {
    const slug = route.params.slug as string;
    loading.value = true;
    error.value = null;
    post.value = null;
    try {
      post.value = await repository.value.getPost(slug);
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to load post';
    } finally {
      loading.value = false;
    }
  }

  function bootstrap() {
    onServerPrefetch(async () => {
      if (strategy.value === 'ssg') {
        await loadPost();
        registerPageState(SSG_PAGE_STATE.blogPost, snapshotPageState());
      }
    });

    if (!hydratedFromSsg && !ssgClient) {
      onMounted(loadPost);
    }

    if (!ssgClient) {
      watch(() => [route.params.slug, integrationMode.value], loadPost);
    }

    useContentRefresh(loadPost);
  }

  return {
    post,
    loading,
    error,
    bootstrap,
  };
}
