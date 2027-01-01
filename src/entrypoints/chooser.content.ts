import { defineContentScript } from 'wxt/utils/define-content-script';
import { ChooserPage } from '../chooser-page.ts';
import { ClientId } from '../client-id.ts';
import { NOTICE } from '../connection-text.ts';
import { CONNECTION_STATUS, MESSAGE_TYPE } from '../connections.models.ts';
import type { AccountConnection, AccountPickedMessage, CheckAccountsRequest } from '../connections.models.ts';

async function ask(appName: string, emails: string[]): Promise<readonly AccountConnection[]> {
  const projectNumber = ClientId.projectNumber(new URL(location.href).searchParams.get('client_id'));
  const request: CheckAccountsRequest = { type: MESSAGE_TYPE.CHECK_ACCOUNTS, appName, projectNumber, emails };
  try {
    const answer = await chrome.runtime.sendMessage<CheckAccountsRequest, AccountConnection[] | undefined>(request);
    if (answer) return answer;
  } catch (error) {
    console.warn('[which-google-account] check failed', error);
  }
  return emails.map((email) => ({ email, status: CONNECTION_STATUS.UNKNOWN, matchedNames: [], connectedAt: null, lastPickedAt: null }));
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

    function rememberPick(event: Event): void {
      const email = page.emailAt(event.target);
      const appName = page.readAppName();
      if (!event.isTrusted || !email || !appName) return;
      const message: AccountPickedMessage = { type: MESSAGE_TYPE.ACCOUNT_PICKED, appName, email };
      chrome.runtime.sendMessage(message).catch((error: unknown) => console.warn('[which-google-account] not remembered', error));
    }
    ctx.addEventListener(document, 'click', rememberPick, { capture: true });
    ctx.addEventListener(document, 'keydown', (event) => event.key === 'Enter' && rememberPick(event), { capture: true });

    // Google swaps the steps of the sign-in without loading a new page.
    const observer = new MutationObserver(() => void update());
    observer.observe(document.documentElement, { childList: true, subtree: true });
    ctx.onInvalidated(() => observer.disconnect());
    void update();
  },
});
