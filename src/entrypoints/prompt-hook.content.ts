import { defineContentScript } from 'wxt/utils/define-content-script';
import type { PromptDetail } from '../sign-in-prompt.ts';
import { PROMPT_EVENT, PROMPT_STATE, SignInPrompt } from '../sign-in-prompt.ts';

/** Runs in the page's own world: only there can the site's call for the sign-in window be seen. */
export default defineContentScript({
  matches: ['https://*/*'],
  allFrames: true,
  runAt: 'document_start',
  world: 'MAIN',
  main() {
    if (typeof CredentialsContainer === 'undefined') return;
    CredentialsContainer.prototype.get = SignInPrompt.wrap(CredentialsContainer.prototype.get, (state, projectNumber) => {
      const detail: PromptDetail = { isOpen: state === PROMPT_STATE.OPEN, projectNumber };
      document.dispatchEvent(new CustomEvent(PROMPT_EVENT, { detail: JSON.stringify(detail) }));
    });
  },
});
