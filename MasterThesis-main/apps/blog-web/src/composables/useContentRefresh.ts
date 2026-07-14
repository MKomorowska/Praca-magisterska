import { onMounted, onUnmounted } from 'vue';
import { getBffBaseUrl } from '@/api/storyblok/config';
import { useRenderStrategy } from '@/composables/useRenderStrategy';
import { isSsgClient } from '@/ssg/staticContent';

const REVISION_POLL_MS = 4_000;

type ContentEventMessage =
  | { type: 'connected'; revision?: number }
  | { type: 'content-updated'; action: string; fullSlug: string; revision?: number };

export function useContentRefresh(onRefresh: () => void | Promise<void>): void {
  const { strategy } = useRenderStrategy();
  let eventSource: EventSource | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let lastRevision = 0;
  let disposed = false;

  async function applyRevision(revision: number): Promise<void> {
    if (revision <= lastRevision) {
      return;
    }
    const hadBaseline = lastRevision > 0;
    lastRevision = revision;
    if (hadBaseline) {
      await onRefresh();
    }
  }

  async function pollRevision(): Promise<void> {
    if (disposed || isSsgClient(strategy.value)) {
      return;
    }
    try {
      const response = await fetch(`${getBffBaseUrl()}/api/admin/content-revision`, {
        cache: 'no-store',
      });
      if (!response.ok) {
        return;
      }
      const body = (await response.json()) as { revision?: number };
      if (typeof body.revision === 'number') {
        await applyRevision(body.revision);
      }
    } catch {
    }
  }

  function connectEventSource(): void {
    if (disposed || isSsgClient(strategy.value) || typeof EventSource === 'undefined') {
      return;
    }

    eventSource?.close();
    const url = `${getBffBaseUrl()}/api/admin/content-events`;
    eventSource = new EventSource(url);

    eventSource.onmessage = (message) => {
      try {
        const data = JSON.parse(message.data) as ContentEventMessage;
        if (data.type === 'connected' && typeof data.revision === 'number') {
          void applyRevision(data.revision);
          return;
        }
        if (data.type === 'content-updated') {
          if (typeof data.revision === 'number') {
            void applyRevision(data.revision);
          } else {
            void onRefresh();
          }
        }
      } catch {
      }
    };

    eventSource.onerror = () => {
      eventSource?.close();
      eventSource = null;
    };
  }

  onMounted(() => {
    if (isSsgClient(strategy.value)) {
      return;
    }

    void pollRevision();
    pollTimer = setInterval(() => {
      void pollRevision();
    }, REVISION_POLL_MS);

    connectEventSource();
  });

  onUnmounted(() => {
    disposed = true;
    eventSource?.close();
    eventSource = null;
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  });
}
