import { ClientId } from './client-id.ts';

/**
 * Sent on `document` from the page's world to the extension's, with a PromptDetail as JSON. Any page can fake it, so it
 * only says that a window was opened or closed and for which app; the page gets no answer.
 */
export const PROMPT_EVENT = 'which-google-account:prompt';
export const PROMPT_STATE = { OPEN: 'open', CLOSED: 'closed' } as const;
export type PromptState = (typeof PROMPT_STATE)[keyof typeof PROMPT_STATE];

export interface PromptDetail {
  readonly isOpen: boolean;
  readonly projectNumber: string | null;
}

const GOOGLE_HOST = 'accounts.google.com';
const SILENT_MEDIATION = 'silent';

type GetCredential = (options?: CredentialRequestOptions) => Promise<Credential | null>;
/** FedCM is not in TypeScript's DOM types yet. */
interface IdentityRequest {
  readonly mediation?: string;
  readonly identity?: { readonly providers?: readonly { readonly configURL?: string; readonly clientId?: string }[] };
}

/** Tells when a site asks the browser for its "Sign in with Google" window (FedCM, used by Google One Tap). */
export class SignInPrompt {
  static isGoogle(options: unknown): boolean {
    try {
      const { mediation, identity } = (options ?? {}) as IdentityRequest;
      if (mediation === SILENT_MEDIATION || !Array.isArray(identity?.providers)) return false;
      return identity.providers.some(({ configURL }) => URL.parse(String(configURL))?.hostname === GOOGLE_HOST);
    } catch {
      return false; // odd options must fail in the browser, as without the extension, never here
    }
  }

  static projectNumber(options: unknown): string | null {
    return ClientId.projectNumber((options as IdentityRequest).identity?.providers?.[0]?.clientId);
  }

  static parseDetail(detail: unknown): PromptDetail | null {
    try {
      const { isOpen, projectNumber } = JSON.parse(String(detail)) as Partial<PromptDetail>;
      return { isOpen: isOpen === true, projectNumber: ClientId.projectNumber(projectNumber) };
    } catch {
      return null;
    }
  }

  /** The site gets exactly the promise it would get without the extension. */
  static wrap(original: GetCredential, notify: (state: PromptState, projectNumber: string | null) => void): GetCredential {
    // A site can ask several times at once: the browser shows one window and refuses the other requests immediately.
    let waiting = 0;
    return function (this: unknown, options) {
      const promise = original.call(this, options);
      if (SignInPrompt.isGoogle(options)) {
        if (++waiting === 1) notify(PROMPT_STATE.OPEN, SignInPrompt.projectNumber(options));
        const closed = (): void => {
          if (--waiting === 0) notify(PROMPT_STATE.CLOSED, null);
        };
        promise.then(closed, closed);
      }
      return promise;
    };
  }
}
