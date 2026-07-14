<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue';
</script>

<template>
  <div class="app">
    <AppHeader />
    <main>
      <RouterView />
    </main>
  </div>
</template>

<style>
*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family:
    system-ui,
    -apple-system,
    'Segoe UI',
    Roboto,
    sans-serif;
  color: #0f172a;
  background: #f8fafc;
}

h1,
h2,
h3,
h4,
h5,
h6 {
  font-family:
    'Palatino Linotype',
    Palatino,
    'Book Antiqua',
    serif;
}

.app main {
  min-height: calc(100vh - 4rem);
}
</style>
