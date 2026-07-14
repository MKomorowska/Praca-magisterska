<script setup lang="ts">
import type { GallerySection } from 'blog-types';

defineProps<{
	blok: GallerySection;
}>();
</script>

<template>
	<section class="gallery">
		<header class="header">
			<h2>{{ blok.title }}</h2>
			<p v-if="blok.excerpt" class="excerpt">{{ blok.excerpt }}</p>
		</header>

		<div class="grid">
			<figure v-for="photo in blok.photos" :key="photo.filename" class="tile">
				<img :src="photo.filename" :alt="photo.alt" loading="lazy" />
			</figure>
		</div>
	</section>
</template>

<style scoped>
.gallery {
	padding-top: 2rem;
}

.header {
	margin-bottom: 1.25rem;
}

h2 {
	margin: 0 0 0.5rem;
	font-size: 1.5rem;
}

.excerpt {
	margin: 0;
	color: #565656;
}

.grid {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
	gap: 1rem;
}

.tile {
	margin: 0;
	overflow: hidden;
	border-radius: 0.75rem;
	background: #fff;
	border: 1px solid #e2e8f0;
}

img {
	display: block;
	width: 100%;
	height: 12rem;
	object-fit: cover;
}
</style>
