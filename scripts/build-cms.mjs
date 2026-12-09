// Builds the Sveltia CMS admin as its own tiny static site in dist-cms/,
// deployed to a separate Cloudflare Pages project (tafano-cms) at
// cms.tafano.co.uk. The public site never contains an /admin route.
import { build } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../cms/', import.meta.url));
await build({
  root,
  logLevel: 'warn',
  build: {
    outDir: fileURLToPath(new URL('../dist-cms/', import.meta.url)),
    emptyOutDir: true,
    sourcemap: false,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 6000,
  },
});
console.log('CMS built to dist-cms/');
