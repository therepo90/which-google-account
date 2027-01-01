export const CONNECTION_STATUS = {
  CONNECTED: 'connected',
  PROBABLE: 'probable',
  NOT_FOUND: 'not-found',
  UNKNOWN: 'unknown',
} as const;
export type ConnectionStatus = (typeof CONNECTION_STATUS)[keyof typeof CONNECTION_STATUS];

export interface AppMatch {
  readonly status: ConnectionStatus;
  /** Names from Google's list that led to the status. */
  readonly matchedNames: readonly string[];
}

export interface AccountConnection extends AppMatch {
  readonly email: string;
  /** When access was given, in milliseconds since the epoch; Google does not tell when it was last used. */
  readonly connectedAt: number | null;
  /** When the account was last picked for the app in this browser; kept by the extension. */
  readonly lastPickedAt: number | null;
}

export interface ConnectedApp {
  readonly name: string;
  /** Host of the app's home page; Google does not give it for every app. */
  readonly homeHost: string | null;
  /** Address of the app's own page, relative to the list. It changes each time the list is read. */
  readonly detailsUrl: string | null;
}

export interface AppDetails {
  readonly connectedAt: number;
  readonly projectNumbers: readonly string[];
}

export interface ConnectionsPage {
  readonly email: string;
  readonly apps: readonly ConnectedApp[];
}

export const MESSAGE_TYPE = {
  CHECK_ACCOUNTS: 'check-accounts',
  CHECK_SITE: 'check-site',
  PROMPT_CHANGED: 'prompt-changed',
  ACCOUNT_PICKED: 'account-picked',
  TOGGLE_PANEL: 'toggle-panel',
} as const;

/** From the account chooser: which of these accounts is connected to the app? */
export interface CheckAccountsRequest {
  readonly type: typeof MESSAGE_TYPE.CHECK_ACCOUNTS;
  readonly appName: string;
  /** Google project number of the app, when the page gives it. */
  readonly projectNumber: string | null;
  readonly emails: readonly string[];
}

/** From a site that opened the browser's sign-in window: which signed-in account is connected to it? */
export interface CheckSiteRequest {
  readonly type: typeof MESSAGE_TYPE.CHECK_SITE;
  readonly host: string;
  readonly projectNumber: string | null;
}

/** The browser's sign-in window was opened or closed by some frame of a tab. */
export interface PromptChangedMessage {
  readonly type: typeof MESSAGE_TYPE.PROMPT_CHANGED;
  readonly isOpen: boolean;
  readonly projectNumber: string | null;
}

/** The user picked an account in the account chooser. */
export interface AccountPickedMessage {
  readonly type: typeof MESSAGE_TYPE.ACCOUNT_PICKED;
  readonly appName: string;
  readonly email: string;
}

/** The user clicked the extension's icon. */
export interface TogglePanelMessage {
  readonly type: typeof MESSAGE_TYPE.TOGGLE_PANEL;
}

export type ExtensionMessage = 
  | CheckAccountsRequest
  | CheckSiteRequest
  | PromptChangedMessage
  | AccountPickedMessage
  | TogglePanelMessage;

export interface KnownSite {
  readonly names: readonly string[];
  readonly domains: readonly string[];
}

export type FetchPage = (url: string, init: RequestInit) => Promise<Response>;
