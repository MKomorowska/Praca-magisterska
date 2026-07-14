import type { Request } from 'express';

export type DataMode = 'live' | 'event';

export function getDataMode(req: Request): DataMode {
  const header = req.get('X-Integration-Mode');
  return header === 'event' ? 'event' : 'live';
}

export function logCacheResult(
  mode: DataMode,
  path: string,
  result: 'HIT' | 'MISS' | 'LIVE',
): void {
  if (mode === 'event') {
    console.info(
      JSON.stringify({
        integration: 'event',
        path,
        cache: result,
      }),
    );
  }
}
