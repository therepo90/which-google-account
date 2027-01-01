import { defineBackground } from 'wxt/utils/define-background';
import { AccountChecker } from '../account-checker.ts';
import { BuildUpdater } from '../build-updater.ts';
import type { BuildInfo } from '../build-updater.ts';
import { MESSAGE_TYPE } from '../connections.models.ts';
import type { AccountConnection, ExtensionMessage } from '../connections.models.ts';

/** Put in by wxt.config.ts. */
declare const BUILD_ID: string;

const RELOAD_DELAY_MS = 100; // lets the answer reach the page first
const TOP_FRAME_ID = 0;

export default defineBackground(() => {
  const checker = new AccountChecker((url, init) => fetch(url, init), {
    origin: 'https://myaccount.google.com',
    timeoutMs: 15_000,
    maxAccounts: 10,
    batchSize: 4,
    maxDates: 3,
  });
  const updater = new BuildUpdater(BUILD_ID, async () => {
    const response = await fetch(chrome.runtime.getURL('build.json'), { cache: 'no-store' });
    return (await response.json()) as BuildInfo;
  });

  const openWelcomePage = (): void => void chrome.tabs.create({ url: chrome.runtime.getURL('/welcome.html') });
  chrome.action.onClicked.addListener(openWelcomePage);
  chrome.runtime.onInstalled.addListener(({ reason }) => {
    if (reason === chrome.runtime.OnInstalledReason.INSTALL) openWelcomePage();
  });

  /** A newer build is loaded only after the answer, so the user never has to refresh the page. */
  async function answer(
    check: () => Promise<AccountConnection[]>,
    sendResponse: (accounts: AccountConnection[]) => void,
  ): Promise<void> {
    sendResponse(await check());
    if (await updater.isOutdated()) setTimeout(() => chrome.runtime.reload(), RELOAD_DELAY_MS);
  }

  chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id) return false;
    switch (message.type) {
      case MESSAGE_TYPE.CHECK_ACCOUNTS:
        void answer(() => checker.checkApp(message.appName, message.emails), sendResponse);
        return true; // keeps the channel open for the asynchronous answer
      case MESSAGE_TYPE.CHECK_SITE:
        void answer(() => checker.checkSite(message.host), sendResponse);
        return true;
      case MESSAGE_TYPE.PROMPT_CHANGED:
        if (sender.tab?.id !== undefined) {
          chrome.tabs
            .sendMessage(sender.tab.id, message, { frameId: TOP_FRAME_ID })
            .catch((error: unknown) => console.warn('[sso-memory] top frame not reached', error));
        }
        return false;
    }
  });
});
