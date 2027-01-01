# HANDOFF: WhichGoogleAccount

Written 2027-01-01. State: **version one is written; unit tests pass and it works in the owner's Chrome on Canva**. 
`sso-memory` was the working name; the folder keeps it.

## The problem

The owner has several Google accounts and several Chrome profiles. When a site offers "Sign in with Google" and
`https://accounts.google.com/v3/signin/accountchooser` opens, they do not know which account they used for that site before.

## What the owner wants

- On the account chooser, show which account is already connected to the app being signed in to.
- The source is Google's own list, `https://myaccount.google.com/connections`, read on behalf of the signed-in user.
- **No recording of sign-ins and no own history or database** (owner, 2027-01-01). Recording the clicked account was
  proposed and rejected: look only at what Google already knows.
- At least the accounts signed in to the current profile must work. Asking other Chrome profiles would be welcome, later.

## Proposed design (first version: one profile, extension only)

1. A Manifest V3 extension with a content script on the account chooser reads the name of the target app and the e-mails
   of the listed accounts.
2. It reads `/connections` for **every account signed in to this profile**, not only the active one, using the
   browser's existing Google session. No password, OAuth client or API key.
3. It matches the app and marks each account with one of:
   - connected to `<app>`
   - no connection found
   - unknown (account signed out, or the page could not be read). Never show this as "no connection".

Only for the owner's own use, loaded unpacked; no Chrome Web Store.

## Questions checked by the test (answers in Findings)

1. Can `/connections` be read by a background `fetch` with host permissions and cookies, or is the list rendered later by
   JavaScript? Fallback: open the page briefly in a background tab and read its DOM.
2. How to address each signed-in account (`/u/0/`, `/u/1/`, `authuser=N`) and how to map an index to an e-mail.
3. Does `/connections` show the whole list at once, and does it give dates or domains, or only app names? Is there a detail page?
4. Does the app name on the chooser match the name on `/connections`? If not, a match is only "probable".
5. What identifies the app in the chooser URL (`client_id`, `redirect_uri`, `app_domain`, `continue`), and the account in its
   DOM (possibly `data-identifier`)?
6. Does Google ask for the password again before showing the list?

Known limits: signed-out accounts cannot be read; an app disconnected from the Google account disappears from the list; a connection
does not prove that the account on the site still exists; the page has no public API that we know of, so a redesign by Google can break it.

## Findings (read-only test, 2027-01-01, one profile, three signed-in accounts)

The fetches ran inside a `myaccount.google.com` page, **not** from an extension's service worker.

1. **Fetch:** the list is in the raw HTML (about 1.7 MB per account). Rows are `a[data-provider-index]`, and their number in the
   HTML was 26 / 20 / 37 for the three accounts. It equalled the rendered rows where both were counted in full (26 and 37) and the 20 rows
   rendered for the other one. Parse the rows; never search the whole text (a search for "canva" hit all three pages, though no row
   has that name). `DOMParser` is blocked by Trusted Types inside Google's page.
2. **Accounts:** `/u/N/connections` works. An index that does not exist redirects to `/u/0/`, so check the final URL and the
   e-mail in the page (`aria-label` of the account button). Before `/u/1` and `/u/2` had been opened in a tab, the fetch failed with
   `TypeError`; afterwards it worked. Probable cause, not confirmed: a first-visit redirect through another origin. Host permissions may
   solve it; otherwise open a background tab. **Later the same day:** the extension's service worker read all three accounts in the
   owner's Chrome, and a mock with such a redirect worked on the first visit too. No fallback is needed for now.
3. **Content:** the whole list comes at once. The rows have names only, but the page's `AF_initDataCallback` data has each app's home
   page, privacy and terms addresses (home page: 71 of 84 entries). The links contain an opaque id that changes between page loads: do not
   use it as a key. The details page (two levels down) gives the date of access and a name, which for the one entry checked was just
   the same domain. No `client_id` was seen.
   Each app's own page (`linkedapps/overview/<id>`, same kind of data) has the date access was given, never the last use. Its details page
   also holds a Google project number, the start of the app's `client_id` (confirmed on investing.com).
4. **Name match:** confirmed for one app (Canva, connected between the two tests): the same name on the chooser and in the list, and the
   new connection was listed within minutes. Names can also repeat: one account has five entries named after the same login
   provider's domain. Such a match can only be "probable".
5. **Chooser:** the URL has `client_id`, `redirect_uri` and `app_domain`. The app name is in `button[data-app-name]`, each
   account's e-mail in `[data-identifier]`. `data-authuser` was `-1` for all, so map accounts by e-mail. The chooser opened as a popup
   window; its page is the normal `/v3/signin/accountchooser`, so a content script should run there too (on Google not tested; a window opened by a link worked in a mock).
6. **Password:** not asked for on any of the three accounts, nor on the details page.

The page language differs between accounts (Polish and English): never depend on visible texts.

## Later, only if version one works

- **Other Chrome profiles.** An extension is isolated to its profile. A small local program (Chrome Native Messaging)
  could pass the question to the extension in other profiles. Without storing anything this works only for profiles that are
  open at that moment.
- A button that opens the site in the right profile (`chrome.exe --profile-directory="..."`). The sign-in has to start
  again there.
- Google One Tap and the popup variant, which do not use the same chooser page.

Rejected: a standalone exe that reads Chrome's cookies (encrypted, fragile, behaves like malware).

## Rules for the test

- Strictly read-only in the owner's Chrome: do not disconnect anything, complete a sign-in or change account settings.
- Do not write the owner's e-mails or list of connected apps to files, fixtures, logs or commits; anonymise samples.
- No `git init` and no commits unless the owner asks.

## Next steps

Seen in the owner's Chrome: the chooser badges on Canva and, in Google's real popup window, on investing.com; the panel on Canva and Quora.
investing.com/portfolio/ asks for the browser's window three times on `window.onload`; Chrome refuses the extra calls at once, which used to hide
the panel (fixed by counting the waiting calls). Its home page's broken layout is the same without the extension. TikTok was not
tested; Instagram has no Google sign-in. The welcome page was checked in a separate Chromium. Test only the
sites the owner names.

Checked in a separate Chromium with mock Google pages, the local API and a test database: project numbers, last picks, the icon's panel, claiming.

1. Deploy zuckduck-api (its changes are in its working tree, not committed), then claim one code for real. Needs the owner's yes.
2. Push to GitHub and make the repository public; the README, the landing page and the store texts link to it. Host the landing page.
3. Not tested in the owner's Chrome: the version with project numbers, last picks and the icon; closing the browser's window hides the
   panel; a narrow window; a site that asks from an embedded frame.
4. Later: a short video with an avatar who gets angry at picking the wrong account; the Chrome Web Store ("Google" in the name can be
   a trademark problem there); a price. Payments are on hold (owner, 2027-01-01).
