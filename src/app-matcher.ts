import { parse } from 'tldts';
import { CONNECTION_STATUS } from './connections.models.ts';
import { KNOWN_SITES } from './known-sites.ts';
import type { AppDetails, AppMatch, ConnectedApp } from './connections.models.ts';

/** Everything but letters and digits of any alphabet: "Stock Analysis" has to equal the "stockanalysis" of a domain. */
const NOT_LETTER_OR_DIGIT = /[^\p{L}\p{N}]/gu;

export interface Candidate {
  readonly name: string;
  /** Null when the page of the app could not be read. */
  readonly details: AppDetails | null;
}

export class AppMatcher {
  /** For the account chooser, which shows the app's name. */
  static matchName(appName: string, apps: readonly ConnectedApp[]): AppMatch {
    const wanted = AppMatcher.normalize(appName);
    if (wanted === '') return AppMatcher.result(CONNECTION_STATUS.UNKNOWN, []);

    const exact = apps.filter(({ name }) => AppMatcher.normalize(name) === wanted);
    if (exact.length > 0) {
      const ambiguous = exact.length > 1 || AppMatcher.isDomain(wanted);
      return AppMatcher.result(ambiguous ? CONNECTION_STATUS.PROBABLE : CONNECTION_STATUS.CONNECTED, exact);
    }

    const similar = apps.filter(({ name }) => AppMatcher.isSimilar(wanted, AppMatcher.normalize(name)));
    return AppMatcher.result(similar.length > 0 ? CONNECTION_STATUS.PROBABLE : CONNECTION_STATUS.NOT_FOUND, similar);
  }

  /** For the browser's sign-in window, where only the address of the site is known. */
  static matchSite(host: string, apps: readonly ConnectedApp[]): AppMatch {
    const site = AppMatcher.parseHost(host);
    if (!site) return AppMatcher.result(CONNECTION_STATUS.UNKNOWN, []);

    const byHomePage = apps.filter(({ homeHost }) => homeHost && AppMatcher.parseHost(homeHost)?.domain === site.domain);
    if (byHomePage.length > 0) return AppMatcher.result(CONNECTION_STATUS.CONNECTED, byHomePage);

    // The home page can be missing or be the company's (ChatGPT: openai.com, Reddit: redditinc.com).
    const known = KNOWN_SITES.find(({ domains }) => domains.includes(site.domain));
    const knownNames = known?.names.map((name) => AppMatcher.normalize(name)) ?? [];
    const byKnownName = apps.filter(({ name }) => knownNames.includes(AppMatcher.normalize(name)));
    if (byKnownName.length > 0) return AppMatcher.result(CONNECTION_STATUS.CONNECTED, byKnownName);

    const byName = apps.filter(({ name, homeHost }) => {
      const normalized = AppMatcher.normalize(name);
      const homeDomain = homeHost && AppMatcher.parseHost(homeHost)?.domain;
      return (
        (homeDomain && known?.domains.includes(homeDomain)) ||
        knownNames.some((knownName) => AppMatcher.isSimilar(knownName, normalized)) ||
        normalized === site.domain ||
        normalized.split(' ')[0] === site.label ||
        normalized.replace(NOT_LETTER_OR_DIGIT, '') === site.label.replace(NOT_LETTER_OR_DIGIT, '')
      );
    });
    return AppMatcher.result(byName.length > 0 ? CONNECTION_STATUS.PROBABLE : CONNECTION_STATUS.NOT_FOUND, byName);
  }

  /** The project number tells apps with the same name apart; without it the match by name stays as it is. */
  static confirm(
    match: AppMatch,
    candidates: readonly Candidate[],
    projectNumber: string | null,
  ): AppMatch & { readonly connectedAt: number | null } {
    const sameApp = candidates.filter(
      ({ details }) => projectNumber !== null && details?.projectNumbers.includes(projectNumber),
    );
    if (sameApp.length > 0) {
      return { status: CONNECTION_STATUS.CONNECTED, ...AppMatcher.summary(sameApp) };
    }
    const areOtherApps =
      projectNumber !== null &&
      candidates.length > 0 &&
      candidates.every(({ details }) => (details?.projectNumbers.length ?? 0) > 0);
    // A shared domain such as auth0.com says nothing about the app, so other numbers mean other apps.
    if (areOtherApps && candidates.every(({ name }) => AppMatcher.isDomain(name))) {
      return { status: CONNECTION_STATUS.NOT_FOUND, matchedNames: [], connectedAt: null };
    }
    // A real name can belong to several projects of one owner (web, phone), but also to an app that only pretends.
    const status = areOtherApps ? CONNECTION_STATUS.PROBABLE : match.status;
    return { ...match, status, connectedAt: AppMatcher.summary(candidates).connectedAt };
  }

  private static summary(candidates: readonly Candidate[]): { matchedNames: string[]; connectedAt: number | null } {
    const dates = candidates.map(({ details }) => details?.connectedAt).filter((date) => date !== undefined);
    return {
      matchedNames: [...new Set(candidates.map(({ name }) => name))],
      connectedAt: dates.length > 0 ? Math.max(...dates) : null,
    };
  }

  private static result(status: AppMatch['status'], apps: readonly ConnectedApp[]): AppMatch {
    return { status, matchedNames: [...new Set(apps.map(({ name }) => name))] };
  }

  private static parseHost(host: string): { domain: string; label: string } | null {
    const shared = parse(host, { allowPrivateDomains: true });
    // carrd.co gives each customer a subdomain, so there it is a suffix, but it is a site of its own too.
    const { domain, domainWithoutSuffix } = shared.domain ? shared : parse(host);
    return domain && domainWithoutSuffix ? { domain, label: domainWithoutSuffix } : null;
  }

  private static normalize(name: string): string {
    return name.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean).join(' ');
  }

  /** Google shows a bare domain for apps without a verified name; many apps can share it (e.g. auth0.com). */
  private static isDomain(name: string): boolean {
    return name.includes('.') && !name.includes(' ');
  }

  /** "TikTok" and "TikTok - Short Videos": one name is the beginning of the other, cut at a word. */
  private static isSimilar(a: string, b: string): boolean {
    return a.startsWith(`${b} `) || b.startsWith(`${a} `);
  }
}
