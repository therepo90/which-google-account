# 0006. Claims on the server, open source under MIT, name WhichGoogleAccount

Date: 2027-01-01 · Status: Accepted · Amends 0004

## Decision

- Codes are claimed at `POST /api/which-google-account/claims` of zuckduck-api (its ADR 0008), so each works once. The extension ships no code
  hashes. It sends the code, a random installation id and the version, never an e-mail address. A claim still unlocks nothing.
- The extension is called WhichGoogleAccount and is open source (`therepo90/which-google-account`). The MIT licence is the agent's proposal
  and can be changed until the repository is public.
- The landing page (`site/`, plain Vite, `npm run site:build` → `dist-site/`) and the README put safety first. They state only what the code
  does, name RepoGamesStudio as the maker of CookiesBlock and do not mention RemoveAnnoyance.

## Consequences

- Claiming works only after the new zuckduck-api is deployed.
- `docs/`, `AGENTS.md` and `HANDOFF.md` become public with the repository.
