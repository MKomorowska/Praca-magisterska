<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { useRenderStrategy } from '@/composables/useRenderStrategy';
import IntegrationSwitcher from './IntegrationSwitcher.vue';
import RenderStrategyBadge from './RenderStrategyBadge.vue';

const { blogListRouteForStrategy } = useRenderStrategy();
</script>

<template>
  <header class="header">
    <nav class="nav">
      <span class="brand">Travel Blog</span>
      <RouterLink :to="blogListRouteForStrategy('csr')">Blog (CSR)</RouterLink>
      <RouterLink :to="blogListRouteForStrategy('ssg')">Blog (SSG)</RouterLink>
      <RenderStrategyBadge />
    </nav>
    <IntegrationSwitcher />
  </header>
</template>

<style scoped>
.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #e2e8f0;
}

.nav {
  display: flex;
  gap: 1rem;
  align-items: center;
}

.brand {
  font-weight: 700;
  margin-right: 0.5rem;
}

a {
  color: #535353;
  text-decoration: none;
}

a.router-link-active {
  color: #212121;
  font-weight: 600;
}
</style>
