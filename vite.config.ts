import { defineConfig, loadEnv } from 'vite';

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const rawZh = (env.VITE_AUTHOR_NAME ?? '').trim();
  const rawEn = (env.VITE_AUTHOR_NAME_EN ?? '').trim();
  const authorName = escapeHtmlAttr(rawZh || rawEn || '张三');

  return {
    plugins: [
      {
        name: 'inject-author-meta',
        transformIndexHtml(html) {
          return html.replaceAll('__AUTHOR_NAME__', authorName);
        },
      },
    ],
    build: {
      target: 'esnext',
      outDir: 'dist',
      assetsInlineLimit: 4096,
    },
  };
});
