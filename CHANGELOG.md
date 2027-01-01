# Changelog

## Unreleased

## 2027-01-01 – fix: security review, short landing page

### Fixed

- A site could guess the e-mail addresses shown in the panel by searching the page's text.
- An app that only uses the name of a connected one is no longer shown as surely connected.
- A site can no longer make the extension read Google's pages without a limit.

### Changed

- New, shorter landing page; new colours of the icon and the welcome page.

## 2027-01-01 – feat: deploy the landing page with CapRover

### Added

- The landing page can be deployed to CapRover.

## 2027-01-01 – feat: WhichGoogleAccount – exact matching, last picks, claims, landing page

### Added

- Apps are recognised by their Google project number, so several apps of one login provider are told apart.
- "Last picked" date of each account, kept only in this browser, with a "Forget my picks" button.
- A click on the extension's icon shows which account is connected to the current site.
- An icon, a landing page with a privacy policy, a README, a security policy and the MIT licence.

### Changed

- The extension is called WhichGoogleAccount.
- Codes are claimed on the server: each code, installation and network once.

## 2027-01-01 – feat: show which Google account is connected to a site

### Added

- First version: Google's account chooser shows next to each account whether it is connected to the app, probably connected, not
  connected, or unknown. Works for the accounts signed in to the current Chrome profile and stores nothing.
- After a new build the extension reloads itself the next time the account chooser opens.
- When a site opens the browser's own "Sign in to … with google.com" window, a panel beside it lists the signed-in accounts and
  which of them is connected to the site. For this the extension now runs on all HTTPS sites.
- Apps are also recognised by the address of their home page, which Google keeps in its list.
- A list of 605 popular sites makes finding a connection more certain, e.g. ChatGPT or Reddit.
- Welcome page with a playable example and a form to claim a free copy with a code. It opens after installation and by a click on the
  extension's icon.
- The result says since when the account is connected. Google does not tell when a connection was last used.

### Fixed

- The panel vanished at once on sites that ask for the sign-in window several times, e.g. investing.com.

### Changed

- The extension is built with WXT; it stays in the same `dist/` folder, so it does not have to be added to Chrome again.
- The result is shown under the e-mail instead of at the right edge.
