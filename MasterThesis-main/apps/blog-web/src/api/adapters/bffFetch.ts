import type { IntegrationMode } from 'blog-types';
import { getBffBaseUrl } from '../storyblok/config';

export async function bffFetch<T>(
  path: string,
  integration: Extract<IntegrationMode, 'bff' | 'event'>,
): Promise<T> {
  const base = getBffBaseUrl();
  const url = `${base}${path}`;
  const started = performance.now();
  const response = await fetch(url, {
    headers: {
      'X-Integration-Mode': integration,
    },
    cache: 'no-store',
  });
  const durationMs = Math.round(performance.now() - started);

  console.info(
    JSON.stringify({
      integration,
      endpoint: path,
      status: response.status,
      durationMs,
    }),
  );

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `BFF request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}
