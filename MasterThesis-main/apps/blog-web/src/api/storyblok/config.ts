export function getStoryblokVersion(): 'draft' | 'published' {
  return import.meta.env.VITE_STORYBLOK_VERSION === 'published'
    ? 'published'
    : 'draft';
}

function normalizeBaseUrl(value: string | undefined, fallback: string): string {
  return (value?.replace(/\/$/, '') || fallback);
}

function ssgBuildAllIntegrations(): boolean {
  return (
    import.meta.env.VITE_SSG_BUILD_ALL_INTEGRATIONS === '1' ||
    import.meta.env.VITE_SSG_BUILD_ALL_INTEGRATIONS === 'true'
  );
}

function ssgBuildGatewayUrl(): string | undefined {
  const value = import.meta.env.VITE_SSG_BUILD_GATEWAY_URL?.trim();
  if (value) {
    return value.replace(/\/$/, '');
  }
  if (import.meta.env.SSR && ssgBuildAllIntegrations()) {
    return 'http://api-gateway:3001';
  }
  return undefined;
}

function ssgBuildBffUrl(): string | undefined {
  const value = import.meta.env.VITE_SSG_BUILD_BFF_URL?.trim();
  if (value) {
    return value.replace(/\/$/, '');
  }
  if (import.meta.env.SSR && ssgBuildAllIntegrations()) {
    return 'http://bff:3002';
  }
  return undefined;
}

export function getApiGatewayBaseUrl(): string {
  if (import.meta.env.SSR) {
    const buildUrl = ssgBuildGatewayUrl();
    if (buildUrl) {
      return buildUrl;
    }
  }
  return normalizeBaseUrl(import.meta.env.VITE_API_GATEWAY_URL, '/api-gateway');
}

export function getBffBaseUrl(): string {
  if (import.meta.env.SSR) {
    const buildUrl = ssgBuildBffUrl();
    if (buildUrl) {
      return buildUrl;
    }
  }
  return normalizeBaseUrl(import.meta.env.VITE_BFF_URL, '/api-bff');
}

export function buildApiUrl(
  base: string,
  pathname: string,
  params?: Record<string, string>,
): string {
  const root = base.replace(/\/$/, '');
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const url = `${root}${path}`;
  if (!params || Object.keys(params).length === 0) {
    return url;
  }
  const search = new URLSearchParams(params).toString();
  return `${url}?${search}`;
}
