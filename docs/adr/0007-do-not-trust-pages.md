# 0007. Do not trust pages: results of the security review

Date: 2027-01-01 · Status: Accepted · Amends 0003, 0005

## Context

A review before the first release, with attacks from a test page in Chromium. A page could guess the e-mails in the panel letter by letter with
`window.find()`, which also searches closed shadow roots.

## Decision

- The panel's list is `inert`, so it is not searched; screen readers get it from a label. Its host element has no size and only the close
  button can be hit, so a page cannot measure the list.
- The service worker uses what the browser says about the sender (tab, frame, origin), never what the message says. Results for the chooser go
  only to the top frame of `accounts.google.com`, results for a site only to its top frame.
- At most 12 checks a minute for each tab, because any page can fake a sign-in window.
- The last picks can be read only by the extension's own pages (`TRUSTED_CONTEXTS`).
- An app with a known name but another project number is only "probably connected": it may just pretend.
- Odd options of a site's sign-in request never fail in the extension's code.

## Consequences

- A page can still find out that the extension is installed.
- The advisories of cheerio's packages (denial of service by deeply nested HTML) stay: only Google's own pages are parsed.
