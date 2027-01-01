# 0004. Known sites list, welcome page and claim codes

Date: 2027-01-01 · Status: Accepted · Amends 0003

## Context

The owner wants a predefined list of popular sites for better matching, and a welcome page where people claim a free copy with a code from
a post. Payments are left out for now.

## Decision

- `src/known-sites.ts`: 605 popular sites with the names of their apps and their domains, written by hand. An app with a listed name means
  "connected"; an app of the same owner only "probably connected". This replaces 0003's "no predefined list".
- `welcome.html` opens after installation and by a click on the extension's icon.
- 200 codes are made once by `npm run codes` into `claim-codes.txt` (git-ignored). The extension ships only their SHA-256 hashes and checks
  them offline. That a copy is claimed is kept in the extension's `localStorage`: the only thing ever stored, nothing about accounts.
- After a new build the running code answers first and reloads afterwards, so users never see a request to refresh.

## Consequences

- Without a server one code works for any number of people, and a claim unlocks nothing: every function works without it.
- The list ages; names and domains were not checked against Google's own list.
