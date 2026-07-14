<script setup lang="ts">
import BlogPostCard from '@/components/BlogPostCard.vue';
import Hero from '@/components/Hero.vue';
import Gallery from '@/components/Gallery.vue';
import { useBlogList } from '@/composables/useBlogList';

const {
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
} = useBlogList();

bootstrap();
</script>

<template>
  <section class="list">
    <p v-if="heroLoading" class="status">Loading hero…</p>
    <p v-else-if="heroError" class="error">{{ heroError }}</p>
    <template v-else-if="hero">
      <Hero :blok="hero" />
    </template>
    <h1>Posts</h1>
    <p class="section-note">Nunc pretium tortor nec convallis sodales. Ut in dignissim erat.</p>
    <p v-if="loading" class="status">Loading posts…</p>
    <p v-else-if="error" class="error">{{ error }}</p>
    <div v-else class="grid">
      <BlogPostCard
        v-for="post in posts"
        :key="post.slug"
        :post="post"
      />
    </div>
    <p v-if="!loading && !error && posts.length === 0" class="status">
      No posts found. Check Storyblok folder <code>blog/</code> and
      <code>version</code> in <code>.env</code>.
    </p>

    <section class="gallery-section">
      <h1>Gallery</h1>
      <p class="section-note">Nunc pretium tortor nec convallis sodales. Ut in dignissim erat.</p>
      <p v-if="galleriesLoading" class="status">Loading galleries…</p>
      <p v-else-if="galleriesError" class="error">{{ galleriesError }}</p>
      <template v-else-if="galleries.length">
        <Gallery v-for="gallery in galleries" :key="gallery.slug" :blok="gallery" />
      </template>
      <p v-else class="status">No galleries found. Create stories inside the `gallery/` folder in Storyblok.</p>
    </section>
  </section>
</template>

<style scoped>
.list {
  max-width: 56rem;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

.grid {
  display: grid;
  gap: 1.5rem;
}

h1 {
  text-align: center;
  font-size: 2.5rem;
  margin-bottom: 0.25rem;
}

.section-note {
  text-align: center;
  margin-top: 0;
  margin-bottom: 1.5rem;
  color: #858585;
  color: #858585;
}

.status {
  color: #858585;
}

.error {
  color: #b91c1c;
}

.gallery-section {
  margin-top: 3rem;
}
</style>
