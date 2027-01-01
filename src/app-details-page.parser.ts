import { load } from 'cheerio/slim';
import { z } from 'zod';
import type { AppDetails } from './connections.models.ts';
import { PageData } from './page-data.ts';

/** [?, ?, [[[id, name, …], [seconds when access was given], ?, ?, ?, ?, [[project number, …], …]], …], …] */
const CLIENTS_INDEX = 4; // counted after the first two elements
const dataSchema = z
  .tuple([
    z.unknown(),
    z.unknown(),
    z.tuple([z.tuple([z.unknown(), z.tuple([z.int().positive()])]).rest(z.unknown())]).rest(z.unknown()),
  ])
  .rest(z.unknown());
const clientsSchema = z.array(z.tuple([z.string()]).rest(z.unknown()));

/** The page of one connected app. Google shows there when access was given; it does not show when it was last used. */
export class AppDetailsPageParser {
  static parse(html: string): AppDetails | null {
    for (const block of PageData.blocks(load(html))) {
      const data = dataSchema.safeParse(block);
      if (!data.success) continue;
      const [, [seconds], ...others] = data.data[2][0];
      const clients = clientsSchema.safeParse(others[CLIENTS_INDEX]);
      return {
        connectedAt: seconds * 1000,
        projectNumbers: clients.success ? clients.data.map(([number]) => number) : [],
      };
    }
    return null;
  }
}
