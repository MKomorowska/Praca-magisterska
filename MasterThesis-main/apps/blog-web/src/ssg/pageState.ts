export const SSG_PAGE_STATE = {
  blogList: 'blog-list',
  blogPost: 'blog-post',
} as const;

export type SsgPageStateKey = (typeof SSG_PAGE_STATE)[keyof typeof SSG_PAGE_STATE];

let pendingPageState: Partial<Record<SsgPageStateKey, unknown>> = {};

export function registerPageState<T>(key: SsgPageStateKey, state: T): void {
  pendingPageState[key] = state;
}

export function takePendingPageState(): Record<string, unknown> {
  const snapshot = { ...pendingPageState };
  pendingPageState = {};
  return snapshot;
}

export function readPageState<T>(state: Record<string, unknown> | undefined, key: SsgPageStateKey): T | undefined {
  if (!state) {
    return undefined;
  }

  return state[key] as T | undefined;
}
