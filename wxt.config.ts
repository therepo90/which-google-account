import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { defineConfig } from 'wxt';

const BUILD_ID = new Date().toISOString();

export default defineConfig({
  srcDir: 'src',
  // One fixed folder for dev and production builds, so the extension loaded in Chrome never has to be added again.
  outDir: 'dist',
  outDirTemplate: '.',
  imports: false,
  // The extension is loaded in the owner's own Chrome profile; WXT must not open another browser.
  webExt: { disabled: true },
  dev: { server: { port: 3717 } },
  manifest: {
    name: 'SSO Memory',
    description: "Shows when signing in with Google which account is already connected to the app. Stores nothing.",
    action: { default_title: 'SSO Memory' },
    minimum_chrome_version: '140',
    host_permissions: ['https://myaccount.google.com/*', 'https://accounts.google.com/*'],
  },
  vite: () => ({ define: { BUILD_ID: JSON.stringify(BUILD_ID) } }),
  hooks: {
    // Written last: the running extension reloads itself when this differs from its own id.
    'build:done': (wxt) => writeFile(path.join(wxt.config.outDir, 'build.json'), JSON.stringify({ buildId: BUILD_ID })),
  },
});
