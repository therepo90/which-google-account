import { defineContentScript } from 'wxt/utils/define-content-script';
import { PROMPT_EVENT, SignInPrompt } from '../sign-in-prompt.ts';

/** Runs in the page's own world: only there can the site's call for the sign-in window be seen. */
export default defineContentScript({
  matches: ['https://*/*'],
  allFrames: true,
  runAt: 'document_start',
  world: 'MAIN',
  main() {
    if (typeof CredentialsContainer === 'undefined') return;
    CredentialsContainer.prototype.get = SignInPrompt.wrap(CredentialsContainer.prototype.get, (state) =>
      document.dispatchEvent(new CustomEvent(PROMPT_EVENT, { detail: state })),
    );
  },
});
