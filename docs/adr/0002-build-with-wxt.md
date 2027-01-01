# 0002. Build with WXT

Date: 2027-01-01 · Status: Accepted

## Context

The first build was a small esbuild script with a hand-written manifest. The owner asked for WXT.

## Decision

- WXT builds the extension: entry points in `src/entrypoints/`, the manifest in `wxt.config.ts`. Their file names follow WXT
  (`background.ts`, `chooser.content.ts`), not the usual `*.main.ts`. Auto-imports are off; imports stay explicit.
- Dev and production builds go to the same folder, `dist/`, so the extension loaded in Chrome stays the same one.
- WXT does not open a browser (`webExt.disabled`): the accounts are in the owner's own profile, where the extension is loaded by hand once.
- The own self-reload (`BuildUpdater`, `dist/build.json`) stays: it also works after `npm run build`, without a running dev server.

## Consequences

- About 100 more development packages.
- `npm run dev` adds WXT's development permissions to `dist/`; finish with `npm run build`.
