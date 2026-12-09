// @ts-check
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import { defineConfig } from 'astro/config';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';

// Static output only: no SSR adapter, server islands, actions or sessions
// (Section 13.4). The canonical host is www.tafano.co.uk, as on IONOS.
export default defineConfig({
  site: 'https://www.tafano.co.uk',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap()],
  build: {
    format: 'directory',
    // No inline <style> or <script>: everything ships as a same-origin file,
    // so the CSP in public/_headers can stay at script-src/style-src 'self'.
    inlineStylesheets: 'never',
  },
  vite: {
    build: { assetsInlineLimit: 0, sourcemap: false },
  },
  markdown: {
    // Raw HTML in markdown (e.g. pasted into the CMS) is sanitised, so it
    // can never inject scripts, iframes or event handlers.
    processor: unified({
      rehypePlugins: [[rehypeSanitize, defaultSchema]],
    }),
    syntaxHighlight: false,
  },
});
