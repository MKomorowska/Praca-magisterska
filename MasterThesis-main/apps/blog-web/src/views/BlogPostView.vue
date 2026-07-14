<script setup lang="ts">
import BlogRichText from '@/components/BlogRichText.vue';
import { useBlogPost } from '@/composables/useBlogPost';

const { post, loading, error, bootstrap } = useBlogPost();

bootstrap();
</script>

<template>
  <article class="post">
    <p v-if="loading" class="status">Loading…</p>
    <p v-else-if="error" class="error">{{ error }}</p>
    <template v-else-if="post">
      <img
        v-if="post.coverUrl"
        :src="post.coverUrl"
        :alt="post.title"
        class="cover"
      />
      <h1>{{ post.title }}</h1>
      <p class="meta">
        <span v-if="post.author">{{ post.author }} · </span>
        <time v-if="post.publishedAt">{{ post.publishedAt }}</time>
      </p>
      <p class="excerpt">{{ post.excerpt }}</p>
      <BlogRichText :body="post.body" />
    </template>
  </article>
</template>

<style scoped>
.post {
  max-width: 42rem;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

.cover {
  width: 100%;
  max-height: 20rem;
  object-fit: cover;
  border-radius: 0.5rem;
  margin-bottom: 1.5rem;
}

.meta,
.excerpt {
  color: #565656;
}

.excerpt {
  font-size: 1.125rem;
  margin-bottom: 1.5rem;
}

.status {
  color: #858585;
}

.error {
  color: #b91c1c;
}
</style>
