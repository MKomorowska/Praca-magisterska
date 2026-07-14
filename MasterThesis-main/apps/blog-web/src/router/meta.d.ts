import 'vue-router';

declare module 'vue-router' {
  interface RouteMeta {
    state?: Record<string, unknown>;
  }
}
