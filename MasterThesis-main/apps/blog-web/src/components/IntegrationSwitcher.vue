<script setup lang="ts">
import { INTEGRATION_MODES, type IntegrationMode } from 'blog-types';
import { useIntegrationMode } from '@/composables/useBlogRepository';
import { useRenderStrategy } from '@/composables/useRenderStrategy';

const { integrationMode, updateMode } = useIntegrationMode();
const { strategy } = useRenderStrategy();

const labels: Record<IntegrationMode, string> = {
  direct: 'Direct API',
  gateway: 'API Gateway',
  bff: 'BFF',
  event: 'Event-driven',
};

const ssgHint =
  'SSG: each integration has its own pre-built HTML. Switching reloads the page. CMS updates require rebuild.';

function onChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value as IntegrationMode;
  updateMode(value);
}
</script>

<template>
  <label class="switcher" :title="strategy === 'ssg' ? ssgHint : undefined">
    <span>Integration</span>
    <select :value="integrationMode" @change="onChange">
      <option v-for="mode in INTEGRATION_MODES" :key="mode" :value="mode">
        {{ labels[mode] }}
      </option>
    </select>
  </label>
</template>

<style scoped>
.switcher {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #212121;
}

select {
  padding: 0.5rem 0.5rem;
  border: 1px solid #cacaca;
  border-radius: 1rem;
  background: #fff;
}
</style>
