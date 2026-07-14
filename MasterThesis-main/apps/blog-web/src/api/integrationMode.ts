import type { IntegrationMode } from 'blog-types';
import { INTEGRATION_MODES } from 'blog-types';

const STORAGE_KEY = 'blog-integration-mode';

export function getIntegrationMode(): IntegrationMode {
  if (typeof localStorage === 'undefined') {
    return 'direct';
  }
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && INTEGRATION_MODES.includes(stored as IntegrationMode)) {
    return stored as IntegrationMode;
  }
  return 'direct';
}

export function setIntegrationMode(mode: IntegrationMode): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  localStorage.setItem(STORAGE_KEY, mode);
}
