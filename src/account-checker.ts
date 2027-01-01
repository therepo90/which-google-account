import { AppDetailsPageParser } from './app-details-page.parser.ts';
import { AppMatcher } from './app-matcher.ts';
import { ConnectionsPageParser } from './connections-page.parser.ts';
import { CONNECTION_STATUS } from './connections.models.ts';
import type { AccountConnection, AppMatch, ConnectionsPage, FetchPage } from './connections.models.ts';

export interface AccountCheckerConfig {
  readonly origin: string;
  readonly timeoutMs: number;
  readonly maxAccounts: number;
  /** How many accounts are read at once; the next batch is read only when the whole previous one existed. */
  readonly batchSize: number;
  /** How many matched apps of one account get a date. */
  readonly maxDates: number;
}

const READ_FAILURE = { NO_SUCH_ACCOUNT: 'no-such-account', UNREADABLE: 'unreadable' } as const;

interface AccountPage extends ConnectionsPage {
  /** Address the list was read from. */
  readonly url: string;
}
type ReadResult = AccountPage | (typeof READ_FAILURE)[keyof typeof READ_FAILURE];

/** Reads Google's list of connected apps for every signed-in account. Keeps nothing between calls. */
export class AccountChecker {
  public constructor(
    private readonly fetchPage: FetchPage,
    private readonly config: AccountCheckerConfig,
  ) {}

  public async checkApp(appName: string, emails: readonly string[]): Promise<AccountConnection[]> {
    const pages = await this.readPages();
    return Promise.all(
      emails.map(async (email) => {
        const page = pages.find((candidate) => candidate.email === email.toLowerCase());
        return page
          ? { ...(await this.withDate(page, AppMatcher.matchName(appName, page.apps))), email }
          : { email, status: CONNECTION_STATUS.UNKNOWN, matchedNames: [], connectedAt: null };
      }),
    );
  }

  /** Accounts that cannot be read are missing from the result: without the chooser their e-mails are not known. */
  public async checkSite(host: string): Promise<AccountConnection[]> {
    const pages = await this.readPages();
    return Promise.all(pages.map((page) => this.withDate(page, AppMatcher.matchSite(host, page.apps))));
  }

  /** Adds the newest date of the matched apps; each date costs one more page, so only a few are read. */
  private async withDate({ email, url, apps }: AccountPage, match: AppMatch): Promise<AccountConnection> {
    const matched = apps.filter(({ name }) => match.matchedNames.includes(name)).slice(0, this.config.maxDates);
    const dates = await Promise.all(matched.map(({ detailsUrl }) => this.readConnectedAt(detailsUrl, url)));
    const known = dates.filter((date) => date !== null);
    return { email, ...match, connectedAt: known.length > 0 ? Math.max(...known) : null };
  }

  private async readConnectedAt(detailsUrl: string | null, listUrl: string): Promise<number | null> {
    const url = detailsUrl === null ? null : URL.parse(detailsUrl, listUrl);
    if (url?.origin !== this.config.origin) return null;
    try {
      const response = await this.fetch(url.href);
      return response.ok ? AppDetailsPageParser.parseConnectedAt(await response.text()) : null;
    } catch (error) {
      console.warn('[sso-memory] date of the connection not read', error);
      return null;
    }
  }

  private fetch(url: string): Promise<Response> {
    return this.fetchPage(url, {
      credentials: 'include',
      cache: 'no-store',
      signal: AbortSignal.timeout(this.config.timeoutMs),
    });
  }

  private async readPages(): Promise<AccountPage[]> {
    const { maxAccounts, batchSize } = this.config;
    const pages: AccountPage[] = [];
    for (let first = 0; first < maxAccounts; first += batchSize) {
      const indexes = Array.from({ length: Math.min(batchSize, maxAccounts - first) }, (_, offset) => first + offset);
      const results = await Promise.all(indexes.map((index) => this.readPage(index)));
      pages.push(...results.filter((result) => typeof result !== 'string'));
      if (results.includes(READ_FAILURE.NO_SUCH_ACCOUNT)) break;
    }
    return pages;
  }

  private async readPage(index: number): Promise<ReadResult> {
    const url = new URL(`/u/${index}/connections`, this.config.origin);
    try {
      const response = await this.fetch(url.href);
      const finalUrl = new URL(response.url);
      // A signed-out account ends on the sign-in page, a missing index on another account's list.
      if (!response.ok || finalUrl.origin !== url.origin || finalUrl.pathname !== url.pathname) {
        await response.body?.cancel(); // over 1 MB that nobody needs
        if (response.ok && finalUrl.origin === url.origin) return READ_FAILURE.NO_SUCH_ACCOUNT;
        console.warn(`[sso-memory] account ${index}: list not available (HTTP ${response.status}, ${finalUrl.host})`);
        return READ_FAILURE.UNREADABLE;
      }
      const page = ConnectionsPageParser.parse(await response.text());
      if (!page) console.warn(`[sso-memory] account ${index}: page not recognised`);
      return page ? { ...page, url: url.href } : READ_FAILURE.UNREADABLE;
    } catch (error) {
      console.warn(`[sso-memory] account ${index}: read failed`, error);
      return READ_FAILURE.UNREADABLE;
    }
  }
}
