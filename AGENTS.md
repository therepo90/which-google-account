# WhichGoogleAccount

The folder and older records use the working name `sso-memory`.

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
- Package for the Chrome Web Store: `npm run build`, then from `dist/`:
  `/c/Windows/System32/tar.exe -a -cf ../release/which-google-account-<version>.zip *` (`release/` is not in git).
- Never trust a page or a message: see ADR 0007 before touching the panel or the service worker.
- The panel stays in a closed shadow root, its list `inert`; never put e-mails where the page can read them.
- `src/known-sites.ts` holds popular sites (names and domains); add a site there when a connection is missed.
- The codes are in `claim-codes.txt` (not in git; never commit or print them), their hashes in zuckduck-api `src/which-google-account`.
- Landing page: `npm run site:dev` (http://localhost:3718). Deploy after commit and push:
  `caprover deploy -a which-google-account -b main -n captain-01` (`Dockerfile`, `captain-definition`, `deploy/nginx.conf`).
- `site/` is the landing page. Its claims, the README and the privacy policy must stay true: change them together with the code.
- Store only the claim and the last picks, never anything from Google's list, and ask for no new permission without the owner's yes.
- Never show "No connection found" for something that could not be read.
- Google's page language differs between accounts: select by attributes, never by visible text.
- Never put real e-mails or lists of connected apps into files, tests, logs or commits.
- In the owner's Chrome only read: never disconnect an app, pick an account or change settings.
- Warnings are in the console of the service worker (`chrome://extensions` → WhichGoogleAccount → "service worker").
