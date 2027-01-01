import { load } from 'cheerio/slim';
import { z } from 'zod';
import type { ConnectionsPage } from './connections.models.ts';
import { PageData } from './page-data.ts';

const ROW_SELECTOR = 'a[data-provider-index]';
const HOME_PAGE_INDEX = 5;

/** Google's own data of the page: [[[id, [name, ?, icon, [privacy], [terms], home page], …], …]] */
const dataSchema = z
  .tuple([z.array(z.tuple([z.string(), z.tuple([z.string()]).rest(z.unknown())]).rest(z.unknown())).min(1)])
  .rest(z.unknown());

export class ConnectionsPageParser {
  /** Returns null when the owner of the page or its list cannot be recognised; the caller must treat that as "unknown". */
  static parse(html: string): ConnectionsPage | null {
    const $ = load(html);
    const emails = $('[aria-label*="@"]')
      .toArray()
      .map((element) => ConnectionsPageParser.emailFromLabel($(element).attr('aria-label') ?? ''))
      .filter((email) => email !== null);
    const email = emails[0];
    if (email === undefined || new Set(emails).size > 1) return null;

    const rows = $(ROW_SELECTOR)
      .toArray()
      .map((row) => ({ name: $(row).text().trim(), detailsUrl: $(row).attr('href') ?? null }))
      .filter(({ name }) => name !== '');
    // An account without apps looks the same as a changed page, so do not claim that nothing is connected.
    if (rows.length === 0) return null;

    const homeHosts = PageData.blocks($)
      .map((block) => ConnectionsPageParser.homeHosts(block))
      .find((hosts) => hosts !== null);
    // The visible rows are the truth; the page's data only adds the home pages, in the same order.
    const fits = homeHosts?.length === rows.length;
    return { email, apps: rows.map((row, index) => ({ ...row, homeHost: (fits && homeHosts[index]) || null })) };
  }

  /** The label reads "<translated text>: <name> (<e-mail>)". */
  private static emailFromLabel(label: string): string | null {
    const email = label.slice(label.lastIndexOf('(') + 1, label.lastIndexOf(')')).trim().toLowerCase();
    return email.includes('@') ? email : null;
  }

  private static homeHosts(block: unknown): (string | null)[] | null {
    const data = dataSchema.safeParse(block);
    return data.success ? data.data[0].map(([, details]) => ConnectionsPageParser.hostOf(details[HOME_PAGE_INDEX])) : null;
  }

  private static hostOf(url: unknown): string | null {
    return typeof url === 'string' ? (URL.parse(url)?.hostname ?? null) : null;
  }
}
