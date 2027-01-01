import { defineContentScript } from 'wxt/utils/define-content-script';
import { ChooserPage } from '../chooser-page.ts';
import { NOTICE } from '../connection-text.ts';
import { CONNECTION_STATUS, MESSAGE_TYPE } from '../connections.models.ts';
import type { AccountConnection, CheckAccountsRequest } from '../connections.models.ts';

async function ask(appName: string, emails: string[]): Promise<readonly AccountConnection[]> {
  const request: CheckAccountsRequest = { type: MESSAGE_TYPE.CHECK_ACCOUNTS, appName, emails };
  try {
    return await chrome.runtime.sendMessage<CheckAccountsRequest, readonly AccountConnection[]>(request);
  } catch (error) {
    console.warn('[sso-memory] check failed', error);
    return emails.map((email) => ({ email, status: CONNECTION_STATUS.UNKNOWN, matchedNames: [], connectedAt: null }));
  }
}

export default defineContentScript({
  matches: ['https://accounts.google.com/*'],
  runAt: 'document_idle',
  main(ctx) {
    const page = new ChooserPage(document);
    let currentKey = '';
    let results: readonly AccountConnection[] | null = null;

    async function update(): Promise<void> {
      const appName = page.readAppName();
      const emails = page.readEmails();
      if (!appName || emails.length === 0) return;

      const key = JSON.stringify([appName, emails]);
      if (key !== currentKey) {
        currentKey = key;
        results = null;
        page.showNotice(NOTICE.CHECKING);
        const answer = await ask(appName, emails);
        if (key !== currentKey) return; // the page moved on to another app meanwhile
        results = answer;
      }
      if (results) page.showResults(results);
    }

    // Google swaps the steps of the sign-in without loading a new page.
    const observer = new MutationObserver(() => void update());
    observer.observe(document.documentElement, { childList: true, subtree: true });
    ctx.onInvalidated(() => observer.disconnect());
    void update();
  },
});
