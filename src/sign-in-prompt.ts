/** Sent on `document` from the page's world to the extension's. Any page can fake it, so it carries nothing but open/closed. */
export const PROMPT_EVENT = 'sso-memory:prompt';
export const PROMPT_STATE = { OPEN: 'open', CLOSED: 'closed' } as const;
export type PromptState = (typeof PROMPT_STATE)[keyof typeof PROMPT_STATE];

const GOOGLE_HOST = 'accounts.google.com';
const SILENT_MEDIATION = 'silent';

type GetCredential = (options?: CredentialRequestOptions) => Promise<Credential | null>;
/** FedCM is not in TypeScript's DOM types yet. */
interface IdentityRequest {
  readonly mediation?: string;
  readonly identity?: { readonly providers?: readonly { readonly configURL?: string }[] };
}

/** Tells when a site asks the browser for its "Sign in with Google" window (FedCM, used by Google One Tap). */
export class SignInPrompt {
  static isGoogle(options: unknown): boolean {
    const { mediation, identity } = (options ?? {}) as IdentityRequest;
    if (mediation === SILENT_MEDIATION || !Array.isArray(identity?.providers)) return false;
    return identity.providers.some(({ configURL }) => URL.parse(String(configURL))?.hostname === GOOGLE_HOST);
  }

  /** The site gets exactly the promise it would get without the extension. */
  static wrap(original: GetCredential, notify: (state: PromptState) => void): GetCredential {
    // A site can ask several times at once: the browser shows one window and refuses the other requests immediately.
    let waiting = 0;
    return function (this: unknown, options) {
      const promise = original.call(this, options);
      if (SignInPrompt.isGoogle(options)) {
        if (++waiting === 1) notify(PROMPT_STATE.OPEN);
        const closed = (): void => {
          if (--waiting === 0) notify(PROMPT_STATE.CLOSED);
        };
        promise.then(closed, closed);
      }
      return promise;
    };
  }
}
