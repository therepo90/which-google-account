import { defineContentScript } from 'wxt/utils/define-content-script';
import { NOTICE } from '../connection-text.ts';
import { MESSAGE_TYPE } from '../connections.models.ts';
import type {
  AccountConnection,
  CheckSiteRequest,
  ExtensionMessage,
  PromptChangedMessage,
} from '../connections.models.ts';
import { PROMPT_EVENT, SignInPrompt } from '../sign-in-prompt.ts';
import type { PromptDetail } from '../sign-in-prompt.ts';
import { PANEL_POSITION, SitePanel } from '../site-panel.ts';
import type { PanelPosition } from '../site-panel.ts';

export default defineContentScript({
  matches: ['https://*/*'],
  allFrames: true,
  runAt: 'document_start',
  main(ctx) {
    const isTopFrame = window === window.top;
    const panel = new SitePanel(window, location.hostname);

    async function show(position: PanelPosition, projectNumber: string | null): Promise<void> {
      if (panel.isVisible) return;
      panel.showNotice(NOTICE.CHECKING, position);
      const request: CheckSiteRequest = { type: MESSAGE_TYPE.CHECK_SITE, projectNumber };
      let accounts: readonly AccountConnection[] = [];
      try {
        // No answer at all means that the service worker refused the request.
        accounts = (await chrome.runtime.sendMessage<CheckSiteRequest, AccountConnection[] | undefined>(request)) ?? [];
      } catch (error) {
        console.warn('[which-google-account] check failed', error);
      }
      if (!panel.isVisible) return; // closed meanwhile
      if (accounts.length === 0) panel.showNotice(NOTICE.NOT_READABLE);
      else panel.showResults(accounts);
    }

    function change({ isOpen, projectNumber }: PromptDetail): void {
      if (isOpen) void show(PANEL_POSITION.BESIDE_BROWSER_WINDOW, projectNumber);
      else panel.hide();
    }

    async function passToTopFrame(detail: PromptDetail): Promise<void> {
      const message: PromptChangedMessage = { type: MESSAGE_TYPE.PROMPT_CHANGED, ...detail };
      try {
        await chrome.runtime.sendMessage(message);
      } catch (error) {
        console.warn('[which-google-account] top frame not told', error);
      }
    }

    // The site may ask from an embedded frame, but the panel belongs to the top page: the service worker passes it on.
    ctx.addEventListener(document, PROMPT_EVENT as keyof DocumentEventMap, (event) => {
      const detail = SignInPrompt.parseDetail((event as CustomEvent<unknown>).detail);
      if (!detail) return;
      if (isTopFrame) change(detail);
      else void passToTopFrame(detail);
    });
    if (!isTopFrame) return;
    chrome.runtime.onMessage.addListener((message: ExtensionMessage) => {
      if (message.type === MESSAGE_TYPE.PROMPT_CHANGED) change(message);
      if (message.type !== MESSAGE_TYPE.TOGGLE_PANEL) return;
      if (panel.isVisible) panel.hide();
      else void show(PANEL_POSITION.CORNER, null);
    });
  },
});
