# 0001. Read /connections live, store nothing

Date: 2027-01-01 · Status: Amended by [0003](0003-panel-for-the-browsers-sign-in-window.md)

## Context

The owner has several Google accounts and does not remember which one was used for a site. Google already lists the connected apps on
`myaccount.google.com/connections`, but has no public API for it that we know of. The owner rejected recording sign-ins.

## Decision

- A Manifest V3 extension, loaded unpacked, for the owner's own use. No `storage` permission, no history, no cache.
- Each time the account chooser opens, the service worker fetches `/u/N/connections` for the accounts of this profile with the browser's
  session and parses the HTML with cheerio (a service worker has no `DOMParser`).
- Accounts are matched by e-mail, never by their order. Apps are matched by name, because the list has no `client_id` or domain.
- Names that several apps can share (repeated, a bare domain, or the beginning of a longer name) give "probably connected".
- Everything that cannot be read, also an empty list, is "unknown", never "no connection".

## Consequences

- Every chooser costs about 1.7 MB per account and a short wait.
- A redesign of Google's pages can break the reading; the result is then "unknown" or no badges.
- An account without any connected app is shown as "unknown".
- Other Chrome profiles are not covered.
