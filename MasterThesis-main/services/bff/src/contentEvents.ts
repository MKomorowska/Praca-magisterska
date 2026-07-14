import type { Request, Response } from 'express';

export type ContentChangedEvent = {
  type: 'content-updated';
  action: string;
  fullSlug: string;
  storyId?: number;
  revision: number;
  at: number;
};

const clients = new Set<Response>();

let contentRevision = 0;

export function getContentRevision(): number {
  return contentRevision;
}

export function bumpContentRevision(): number {
  contentRevision += 1;
  return contentRevision;
}

const HEARTBEAT_MS = 15_000;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

function ensureHeartbeat(): void {
  if (heartbeatTimer) {
    return;
  }
  heartbeatTimer = setInterval(() => {
    if (clients.size === 0) {
      return;
    }
    const ping = `: ping ${Date.now()}\n\n`;
    for (const client of clients) {
      client.write(ping);
    }
  }, HEARTBEAT_MS);
}

export function subscribeContentEvents(req: Request, res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  res.write(
    `data: ${JSON.stringify({ type: 'connected', revision: contentRevision, at: Date.now() })}\n\n`,
  );

  clients.add(res);
  ensureHeartbeat();

  req.on('close', () => {
    clients.delete(res);
  });
}

export function notifyContentUpdated(
  event: Pick<ContentChangedEvent, 'action' | 'fullSlug' | 'storyId'>,
): void {
  const revision = bumpContentRevision();
  const payload: ContentChangedEvent = {
    type: 'content-updated',
    at: Date.now(),
    revision,
    ...event,
  };
  const line = `data: ${JSON.stringify(payload)}\n\n`;

  for (const client of clients) {
    client.write(line);
  }

  console.info(JSON.stringify({ integration: 'event', content_broadcast: payload }));
}
