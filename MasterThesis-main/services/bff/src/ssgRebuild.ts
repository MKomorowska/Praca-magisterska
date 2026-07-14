import { SSG_REBUILD_QUEUE_KEY } from './cache/keys.js';
import { getRedis } from './cache/redis.js';

export type SsgRebuildJob = {
  action: string;
  fullSlug: string;
  storyId?: number;
  at: number;
};

export async function queueSsgRebuild(
  event: Pick<SsgRebuildJob, 'action' | 'fullSlug' | 'storyId'>,
): Promise<void> {
  if (process.env.SSG_REBUILD_ENABLED !== 'true') {
    return;
  }

  const redis = getRedis();
  if (!redis) {
    return;
  }

  const job: SsgRebuildJob = {
    ...event,
    at: Date.now(),
  };

  await redis.lpush(SSG_REBUILD_QUEUE_KEY, JSON.stringify(job));

  console.info(JSON.stringify({ integration: 'event', ssg_rebuild_queued: job }));
}
