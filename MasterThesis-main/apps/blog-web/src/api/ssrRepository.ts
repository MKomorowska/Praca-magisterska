import type { IntegrationMode } from 'blog-types';
import { createBffAdapter } from './adapters/bffAdapter';
import { createDirectAdapter } from './adapters/directAdapter';
import { createEventAdapter } from './adapters/eventAdapter';
import { createGatewayAdapter } from './adapters/gatewayAdapter';
import type { BlogRepository } from './blogRepository';

export function createSsrRepository(mode: IntegrationMode): BlogRepository {
  switch (mode) {
    case 'direct':
      return createDirectAdapter({ bustCdnCache: true });
    case 'gateway':
      return createGatewayAdapter();
    case 'bff':
      return createBffAdapter();
    case 'event':
      return createEventAdapter();
    default:
      return createDirectAdapter({ bustCdnCache: true });
  }
}
