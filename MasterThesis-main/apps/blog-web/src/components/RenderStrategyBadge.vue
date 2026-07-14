<script setup lang="ts">
import { useRenderStrategy } from '@/composables/useRenderStrategy';

const { strategy } = useRenderStrategy();
</script>

<template>
  <span class="badge" :class="strategy">{{ strategy.toUpperCase() }}</span>
</template>

<style scoped>
.badge {
  display: inline-block;
  padding: 0.2rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.badge.csr {
  background: #dbeafe;
  color: #1d4ed8;
}

.badge.ssg {
  background: #dcfce7;
  color: #15803d;
}
</style>
