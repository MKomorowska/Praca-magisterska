import { notifyContentUpdated } from './contentEvents.js';
import { queueSsgRebuild } from './ssgRebuild.js';

export async function publishContentChange(event: {
  action: string;
  fullSlug: string;
  storyId?: number;
}): Promise<void> {
  notifyContentUpdated(event);
  await queueSsgRebuild(event);
}
