import type { IntegrationMode } from 'blog-types';
import { createSsrRepository } from './ssrRepository';
import { createBffAdapter } from './adapters/bffAdapter';
import { createDirectAdapter } from './adapters/directAdapter';
import { createEventAdapter } from './adapters/eventAdapter';
import { createGatewayAdapter } from './adapters/gatewayAdapter';
import type { BlogRepository } from './blogRepository';

export function createBlogRepository(mode: IntegrationMode): BlogRepository {
  if (import.meta.env.SSR) {
    return createSsrRepository(mode);
  }

  switch (mode) {
    case 'direct':
      return createDirectAdapter();
    case 'gateway':
      return createGatewayAdapter();
    case 'bff':
      return createBffAdapter();
    case 'event':
      return createEventAdapter();
    default:
      return createDirectAdapter();
  }
}
