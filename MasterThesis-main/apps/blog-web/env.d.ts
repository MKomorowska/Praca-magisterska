/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_STORYBLOK_DELIVERY_API_TOKEN: string;
  readonly VITE_STORYBLOK_VERSION: 'draft' | 'published';
  readonly VITE_API_GATEWAY_URL: string;
  readonly VITE_BFF_URL: string;
  readonly VITE_SSG_BUILD_ALL_INTEGRATIONS?: string;
  readonly VITE_SSG_BUILD_GATEWAY_URL?: string;
  readonly VITE_SSG_BUILD_BFF_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}
