import { defineContentScript } from 'wxt/utils/define-content-script';
import { NOTICE } from '../connection-text.ts';
import { MESSAGE_TYPE } from '../connections.models.ts';
import type {
  AccountConnection,
  CheckSiteRequest,
  ExtensionMessage,
  PromptChangedMessage,
} from '../connections.models.ts';
import { PROMPT_EVENT, PROMPT_STATE } from '../sign-in-prompt.ts';
import { SitePanel } from '../site-panel.ts';

export default defineContentScript({
  matches: ['https://*/*'],
  allFrames: true,
  runAt: 'document_start',
  main(ctx) {
    const isTopFrame = window === window.top;
    const panel = new SitePanel(window, location.hostname);

    async function show(): Promise<void> {
      if (panel.isVisible) return;
      panel.showNotice(NOTICE.CHECKING);
      const request: CheckSiteRequest = { type: MESSAGE_TYPE.CHECK_SITE, host: location.hostname };
      let accounts: readonly AccountConnection[] = [];
      try {
        accounts = await chrome.runtime.sendMessage<CheckSiteRequest, readonly AccountConnection[]>(request);
      } catch (error) {
        console.warn('[sso-memory] check failed', error);
      }
      if (!panel.isVisible) return; // closed meanwhile
      if (accounts.length === 0) panel.showNotice(NOTICE.NOT_READABLE);
      else panel.showResults(accounts);
    }

    function change(isOpen: boolean): void {
      if (isOpen) void show();
      else panel.hide();
    }

    async function passToTopFrame(isOpen: boolean): Promise<void> {
      const message: PromptChangedMessage = { type: MESSAGE_TYPE.PROMPT_CHANGED, isOpen };
      try {
        await chrome.runtime.sendMessage(message);
      } catch (error) {
        console.warn('[sso-memory] top frame not told', error);
      }
    }

    // The site may ask from an embedded frame, but the panel belongs to the top page: the service worker passes it on.
    ctx.addEventListener(document, PROMPT_EVENT as keyof DocumentEventMap, (event) => {
      const isOpen = (event as CustomEvent<unknown>).detail === PROMPT_STATE.OPEN;
      if (isTopFrame) change(isOpen);
      else void passToTopFrame(isOpen);
    });
    if (!isTopFrame) return;
    chrome.runtime.onMessage.addListener((message: ExtensionMessage) => {
      if (message.type === MESSAGE_TYPE.PROMPT_CHANGED) change(message.isOpen);
    });
  },
});
