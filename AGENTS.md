# sso-memory

Chrome extension (MV3, TypeScript, WXT) that marks on Google's account chooser, and in a panel beside the
browser's own sign-in window, which account is already connected to the app.
Read `docs/adr/` and the Findings in `HANDOFF.md` first.

- `npm run typecheck`, `npm test`, `npm run test:file -- <path>`, `npm run build` (writes `dist/`, loaded unpacked in Chrome). The extension notices a newer
  build when a chooser or the panel opens, answers, then reloads itself: the next page runs the new build. This works only with
  Developer mode on; with it off Chrome disables the extension on reload.
- Agents cannot open `chrome://extensions` in the owner's Chrome. Try changes in a separate Chromium (`--headless=new`,
  `--load-extension`, mock Google pages through `--host-resolver-rules`, Developer mode turned on).
- `entrypoints/chooser.content.ts` → message → `entrypoints/background.ts` → `AccountChecker` → `ConnectionsPageParser` + `AppMatcher`.
- `entrypoints/prompt-hook.content.ts` (page's world, wraps `navigator.credentials.get`) → DOM event → `entrypoints/prompt.content.ts` →
  background → top frame → `SitePanel`. Keep the hook tiny: it runs on every HTTPS site and must never change what the site gets.
- The panel stays in a closed shadow root; never put e-mails where the page can read them.
- `src/known-sites.ts` holds popular sites (names and domains); add a site there when a connection is missed.
- `npm run codes` refuses to overwrite `claim-codes.txt`: the codes may be published already. Never commit or print them.
- Store nothing but the claim, and ask for no new permission without the owner's yes.
- Never show "No connection found" for something that could not be read.
- Google's page language differs between accounts: select by attributes, never by visible text.
- Never put real e-mails or lists of connected apps into files, tests, logs or commits.
- In the owner's Chrome only read: never disconnect an app, pick an account or change settings.
- Warnings are in the console of the service worker (`chrome://extensions` → SSO Memory → "service worker").
