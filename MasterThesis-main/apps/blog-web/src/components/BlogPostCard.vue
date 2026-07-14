<script setup lang="ts">
import type { BlogPostSummary } from 'blog-types';
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { blogPostPath } from '@/router/routes';
import { useIntegrationMode } from '@/composables/useBlogRepository';
import { useRenderStrategy } from '@/composables/useRenderStrategy';

const props = defineProps<{
  post: BlogPostSummary;
}>();

const { strategy, blogPostRoute } = useRenderStrategy();
const { integrationMode } = useIntegrationMode();

const ssgPostHref = computed(() =>
  blogPostPath('ssg', props.post.slug, integrationMode.value),
);
</script>

<template>
  <article class="card">
    <a v-if="strategy === 'ssg'" :href="ssgPostHref" class="card-link">
      <img
        v-if="post.coverUrl"
        :src="post.coverUrl"
        :alt="post.title"
        class="cover"
        loading="lazy"
      />
      <div class="content">
        <h2>{{ post.title }}</h2>
        <p class="meta">
          <span v-if="post.author">{{ post.author }} · </span>
          <time v-if="post.publishedAt">{{ post.publishedAt }}</time>
        </p>
        <p class="excerpt">{{ post.excerpt }}</p>
      </div>
    </a>
    <RouterLink v-else :to="blogPostRoute(post.slug)" class="card-link">
      <img
        v-if="post.coverUrl"
        :src="post.coverUrl"
        :alt="post.title"
        class="cover"
        loading="lazy"
      />
      <div class="content">
        <h2>{{ post.title }}</h2>
        <p class="meta">
          <span v-if="post.author">{{ post.author }} · </span>
          <time v-if="post.publishedAt">{{ post.publishedAt }}</time>
        </p>
        <p class="excerpt">{{ post.excerpt }}</p>
      </div>
    </RouterLink>
  </article>
</template>

<style scoped>
.card {
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  overflow: hidden;
  background: #fff;
}

.card-link {
  display: block;
  color: inherit;
  text-decoration: none;
}

.cover {
  width: 100%;
  height: 12rem;
  object-fit: cover;
}

.content {
  padding: 1rem 1.25rem;
}

h2 {
  margin: 0 0 0.5rem;
  font-size: 1.25rem;
}

.meta {
  margin: 0 0 0.75rem;
  font-size: 0.875rem;
  color: #64748b;
}

.excerpt {
  margin: 0;
  color: #334155;
  line-height: 1.5;
}
</style>
