# 0003. A panel for the browser's sign-in window, matched by home page

Date: 2027-01-01 · Status: Amended by [0004](0004-known-sites-and-claim-codes.md) · Amends 0001

## Context

Sites can open Chrome's own "Sign in to <site> with google.com" window (FedCM, Google One Tap). An extension cannot write into it, and it
shows only the site's domain. `/connections` turned out to hold, in the `AF_initDataCallback` data of the same HTML, the home page of
most apps (71 of 84 entries on three accounts), so 0001's "the list has no domain" is wrong.

## Decision

- The owner agreed to content scripts on all HTTPS sites (2027-01-01). One in the page's world wraps `navigator.credentials.get` and only
  reports that Google's window was asked for or closed; the other draws a panel beside the window. `host_permissions` stay Google only.
- The site's registrable domain (`tldts`, Public Suffix List) equal to that of the home page means "connected". A name that fits the
  domain ("ChatGPT" - chatgpt.com, whose home page is openai.com) means "probably connected".
- No predefined list of popular sites: home pages and names cover what it was meant for. Add single exceptions only when one is found.
- The panel shows the owner's e-mails on a foreign page, so it is in a closed shadow root made in the extension's isolated world.
- Signed-in accounts are found by reading `/u/0..N` in batches of four until an index does not exist.

## Consequences

- Chrome describes the extension as able to read and change data on all websites.
- Any site can fake the request and make the panel appear, but it learns nothing from it.
- Chrome can refuse the window silently (e.g. after it was dismissed) and tell the site later; until then the panel stands alone.
- Signed-out accounts are missing from the panel, because their e-mails are not known there.
