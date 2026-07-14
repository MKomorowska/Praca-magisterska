import type { BlogPostSummary, GallerySection, HeroSection } from 'blog-types';
import { onMounted, onServerPrefetch, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useBlogRepository, useIntegrationMode } from '@/composables/useBlogRepository';
import { useContentRefresh } from '@/composables/useContentRefresh';
import { useRenderStrategy } from '@/composables/useRenderStrategy';
import { readPageState, registerPageState, SSG_PAGE_STATE } from '@/ssg/pageState';
import { isSsgClient, SSG_REBUILD_HINT } from '@/ssg/staticContent';
import type { BlogListPageState } from '@/ssg/types';

export function useBlogList() {
  const route = useRoute();
  const posts = ref<BlogPostSummary[]>([]);
  const galleries = ref<GallerySection[]>([]);
  const loading = ref(true);
  const galleriesLoading = ref(true);
  const hero = ref<HeroSection | null>(null);
  const heroLoading = ref(true);
  const heroError = ref<string | null>(null);
  const error = ref<string | null>(null);
  const galleriesError = ref<string | null>(null);

  const { repository } = useBlogRepository();
  const { integrationMode } = useIntegrationMode();
  const { strategy } = useRenderStrategy();

  function snapshotPageState(): BlogListPageState {
    return {
      posts: posts.value,
      galleries: galleries.value,
      hero: hero.value,
    };
  }

  function applyPageState(state: BlogListPageState) {
    posts.value = state.posts;
    galleries.value = state.galleries;
    hero.value = state.hero;
    loading.value = false;
    galleriesLoading.value = false;
    heroLoading.value = false;
    error.value = null;
    galleriesError.value = null;
    heroError.value = null;
  }

  const restoredPageState =
    !import.meta.env.SSR && strategy.value === 'ssg'
      ? readPageState<BlogListPageState>(route.meta.state, SSG_PAGE_STATE.blogList)
      : undefined;

  const hydratedFromSsg = restoredPageState !== undefined;
  const ssgClient = isSsgClient(strategy.value);

  if (hydratedFromSsg) {
    applyPageState(restoredPageState);
  } else if (ssgClient) {
    loading.value = false;
    galleriesLoading.value = false;
    heroLoading.value = false;
    error.value = SSG_REBUILD_HINT;
  }

  async function loadPosts() {
    loading.value = true;
    error.value = null;
    try {
      posts.value = await repository.value.listPosts();
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to load posts';
      posts.value = [];
    } finally {
      loading.value = false;
    }
  }

  async function loadGalleries() {
    galleriesLoading.value = true;
    galleriesError.value = null;
    try {
      galleries.value = await repository.value.getGallery();
    } catch (e) {
      galleriesError.value = e instanceof Error ? e.message : 'Failed to load galleries';
      galleries.value = [];
    } finally {
      galleriesLoading.value = false;
    }
  }

  async function loadHero() {
    heroLoading.value = true;
    heroError.value = null;
    try {
      hero.value = await repository.value.getHero();
    } catch (e) {
      heroError.value = e instanceof Error ? e.message : 'Failed to load hero';
      hero.value = null;
    } finally {
      heroLoading.value = false;
    }
  }

  async function reloadContent() {
    await Promise.all([loadPosts(), loadHero(), loadGalleries()]);
  }

  function bootstrap() {
    onServerPrefetch(async () => {
      if (strategy.value === 'ssg') {
        await reloadContent();
        registerPageState(SSG_PAGE_STATE.blogList, snapshotPageState());
      }
    });

    if (!hydratedFromSsg && !ssgClient) {
      onMounted(reloadContent);
    }

    if (!ssgClient) {
      watch(integrationMode, reloadContent);
    }

    useContentRefresh(reloadContent);
  }

  return {
    posts,
    galleries,
    loading,
    galleriesLoading,
    hero,
    heroLoading,
    heroError,
    error,
    galleriesError,
    bootstrap,
  };
}
