import path from 'node:path';
import { defineConfig } from 'vite';

/** The landing page: a static site, built into dist-site/. */
export default defineConfig({
  root: import.meta.dirname,
  build: {
    outDir: path.join(import.meta.dirname, '../dist-site'),
    emptyOutDir: true,
    rolldownOptions: {
      input: ['index.html', 'privacy.html'].map((file) => path.join(import.meta.dirname, file)),
    },
  },
});
