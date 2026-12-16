/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AUTHOR_NAME?: string;
  readonly VITE_AUTHOR_NAME_EN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
