<script setup lang="ts">
import { computed } from 'vue';
import { richTextResolver, type StoryblokRichTextDocumentNode } from '@storyblok/richtext';

const props = defineProps<{
  body: unknown;
}>();

const richText = richTextResolver({
  optimizeImages: true,
});

const html = computed(() => {
  if (!props.body || typeof props.body !== 'object') {
    return '';
  }

  return richText.render(props.body as StoryblokRichTextDocumentNode);
});
</script>

<template>
  <div v-if="html" class="richtext" v-html="html"></div>
  <p v-else class="empty">No content.</p>
</template>

<style scoped>
.richtext {
  line-height: 1.7;
}

.richtext :deep(p) {
  margin: 0 0 1rem;
}

.richtext :deep(img) {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 1rem 0;
  border-radius: 0.5rem;
}

.richtext :deep(strong),
.richtext :deep(b) {
  font-weight: 700;
}

.empty {
  color: #ababac;
}
</style>
