import { defineBackground } from 'wxt/utils/define-background';
import { AccountChecker } from '../account-checker.ts';
import { BuildUpdater } from '../build-updater.ts';
import type { BuildInfo } from '../build-updater.ts';
import { MESSAGE_TYPE } from '../connections.models.ts';
import type { AccountConnection, ExtensionMessage, TogglePanelMessage } from '../connections.models.ts';
import { LastPicks } from '../last-picks.ts';
import { RateLimiter } from '../rate-limiter.ts';

/** Put in by wxt.config.ts. */
declare const BUILD_ID: string;

const RELOAD_DELAY_MS = 100; // lets the answer reach the page first
const TOP_FRAME_ID = 0;
const CHOOSER_ORIGIN = 'https://accounts.google.com';
const CHECKS_PER_MINUTE = 12; // any page can fake a sign-in window, and each check reads several pages of Google

export default defineBackground(() => {
  const checker = new AccountChecker((url, init) => fetch(url, init), {
    origin: 'https://myaccount.google.com',
    timeoutMs: 15_000,
    maxAccounts: 10,
    batchSize: 4,
    maxDetails: 8,
  });
  const checksPerTab = new RateLimiter<number>(CHECKS_PER_MINUTE, 60_000);
  // The picks hold e-mail addresses: keep them away from the processes of web pages.
  void chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
  const lastPicks = new LastPicks(chrome.storage.local);
  const updater = new BuildUpdater(BUILD_ID, async () => {
    const response = await fetch(chrome.runtime.getURL('build.json'), { cache: 'no-store' });
    return (await response.json()) as BuildInfo;
  });

  const openWelcomePage = (): void => void chrome.tabs.create({ url: chrome.runtime.getURL('/welcome.html') });

  chrome.action.onClicked.addListener(({ id }) => {
    const message: TogglePanelMessage = { type: MESSAGE_TYPE.TOGGLE_PANEL };
    // Pages of the browser and tabs opened before the extension have no panel.
    if (id === undefined) openWelcomePage();
    else chrome.tabs.sendMessage(id, message, { frameId: TOP_FRAME_ID }).catch(openWelcomePage);
  });
  chrome.runtime.onInstalled.addListener(({ reason }) => {
    if (reason === chrome.runtime.OnInstalledReason.INSTALL) openWelcomePage();
  });

  /** A newer build is loaded only after the answer, so the user never has to refresh the page. */
  async function answer(
    check: () => Promise<AccountConnection[]>,
    sendResponse: (accounts: AccountConnection[]) => void,
  ): Promise<void> {
    sendResponse(await lastPicks.addTo(await check()));
    if (await updater.isOutdated()) setTimeout(() => chrome.runtime.reload(), RELOAD_DELAY_MS);
  }

  chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id || sender.tab?.id === undefined) return false;
    // What the browser says about the sender, never what the message says: a broken page could send anything.
    const tabId = sender.tab.id;
    const isTopFrame = sender.frameId === TOP_FRAME_ID;
    const isChooser = isTopFrame && sender.origin === CHOOSER_ORIGIN;
    switch (message.type) {
      case MESSAGE_TYPE.CHECK_ACCOUNTS:
        if (!isChooser || !checksPerTab.isAllowed(tabId)) return false;
        void answer(() => checker.checkApp(message.appName, message.projectNumber, message.emails), sendResponse);
        return true; // keeps the channel open for the asynchronous answer
      case MESSAGE_TYPE.CHECK_SITE: {
        const host = URL.parse(sender.origin ?? '')?.hostname;
        if (!isTopFrame || !host || !checksPerTab.isAllowed(tabId)) return false;
        void answer(() => checker.checkSite(host, message.projectNumber), sendResponse);
        return true;
      }
      case MESSAGE_TYPE.ACCOUNT_PICKED:
        if (isChooser) void lastPicks.remember(message.appName, message.email, Date.now());
        return false;
      case MESSAGE_TYPE.TOGGLE_PANEL:
        return false; // only sent from here
      case MESSAGE_TYPE.PROMPT_CHANGED:
        chrome.tabs
          .sendMessage(tabId, message, { frameId: TOP_FRAME_ID })
          .catch((error: unknown) => console.warn('[which-google-account] top frame not reached', error));
        return false;
    }
  });
});
