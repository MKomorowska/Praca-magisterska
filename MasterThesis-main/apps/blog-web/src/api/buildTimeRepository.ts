import type { BlogRepository } from './blogRepository';
import { createSsrRepository } from './ssrRepository';

export function createBuildTimeRepository(): BlogRepository {
  return createSsrRepository('direct');
}
