<p align="center"><img src="public/icon/128.png" width="96" alt=""></p>
<h1 align="center">WhichGoogleAccount</h1>
<p align="center">A Chrome extension that shows which of your Google accounts is connected to a site, right where you sign in.</p>

<p align="center">
  <img alt="Open source, MIT" src="https://img.shields.io/badge/open_source-MIT-0b5c34">
  <img alt="Chrome Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest_V3-0b5c34">
  <img alt="No tracking" src="https://img.shields.io/badge/tracking-none-0b5c34">
  <img alt="No remote code" src="https://img.shields.io/badge/remote_code-none-0b5c34">
</p>

![The panel beside Chrome's sign-in window: one of three accounts is connected](site/public/panel.png)

## 🚀 How to use it

1. Be signed in to your Google accounts in Chrome. Accounts that are signed out cannot be checked.
2. Go to any site and choose to sign in with Google.
3. The account connected to the site is marked, with the date. No window? Click the extension's icon.

## 🔒 Is it safe?

| | |
| --- | --- |
| 🏠 **Stays in your browser** | Your e-mails and connected apps are never sent anywhere. |
| 🔑 **No passwords** | It does not read passwords and does not sign in for you. |
| 👀 **Read only** | It does not change anything in your Google account. |
| 🚫 **No tracking** | No analytics, no ads, no user accounts. |
| 📦 **No remote code** | Everything it runs is in the package and in this repository. |
| 🧱 **Hidden from sites** | Its panel is in a closed shadow root, so a site cannot read your other e-mails from it. |

### 🛂 Permissions, and why

| Permission | Why |
| --- | --- |
| `myaccount.google.com`, `accounts.google.com` | To read which apps your accounts are connected to, with the session you already have. |
| `storage` | To remember, only in this browser, which account you last picked. Erase it with "Forget my picks". |
| Runs on all HTTPS sites | Any site can open Google's sign-in window, and Chrome has no smaller permission for noticing it. |

It does **not** ask for history, cookies, downloads, tabs or web requests.

### 🌐 The only request outside Google

Claiming a free copy, and only when you press the button: the code, a random installation number and the version are sent to our server, which also
stores your IP address. See [`src/claim-client.ts`](src/claim-client.ts) and the [privacy policy](site/privacy.html).

### 🔍 Check it yourself

- What runs on every site: [`prompt-hook.content.ts`](src/entrypoints/prompt-hook.content.ts) and
  [`sign-in-prompt.ts`](src/sign-in-prompt.ts). They notice the sign-in window and nothing else.
- All network requests: [`account-checker.ts`](src/account-checker.ts) (Google) and [`claim-client.ts`](src/claim-client.ts).
- The manifest: [`wxt.config.ts`](wxt.config.ts).
- Found a problem? See [SECURITY.md](SECURITY.md).

## 🛠️ Build it

Node 26.

```sh
npm ci
npm test
npm run build
```

Then open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick the `dist` folder.

## ℹ️ About

Made by [RepoGamesStudio](https://therepo90.github.io), the maker of CookiesBlock. [MIT licence](LICENSE).
Not made or endorsed by Google. Google and Chrome are trademarks of Google LLC.
