<script setup lang="ts">
import type { HeroSection } from 'blog-types';

defineProps<{ blok: HeroSection }>();
</script>

<template>
  <section class="hero">
    <div class="left">
      <p class="intro">{{ blok.intro }}</p>
      <h2 class="header">{{ blok.header }}</h2>
      <p class="excerpt">{{ blok.excerpt }}</p>
    </div>
    <div class="right" v-if="blok.image">
      <div class="photo-wrap">
        <img :src="blok.image.filename" :alt="blok.image.alt ?? ''" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
    margin-top: 2rem;
  display: flex;
  flex-direction: row;
  gap: 4rem;
  align-items: center;
  margin-bottom: 4rem;
}
.left .intro {
  color: #858585;
  margin: 0 0 0.5rem;
}
.left .header {
  margin: 0 0 0.5rem;
  font-size: 3rem;
}
.left .excerpt {
  margin: 0;
  color: #565656;
}
.photo-wrap {
  position: relative;
  display: inline-block;
  width: 24rem;
  height: 24rem;
}

  .photo-wrap::before {
  content: '';
  position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    border: 2px solid #303030;
    border-radius: 50%;
    background: #303030;
    z-index: 0;
    transform: translateX(15px);
 }

.photo-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 50%;
  display: block;
  position: relative;
  z-index: 1;
}
@media (max-width: 768px) {
  .hero { grid-template-columns: 1fr; }
  .photo-wrap { width: 14rem; height: 14rem; }
  .photo-wrap::before { top: 0; left: 0; width: 100%; height: 100%; transform: translateX(8px); }
}
</style>
