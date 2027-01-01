import { load } from 'cheerio/slim';
import { z } from 'zod';
import { PageData } from './page-data.ts';

/** [?, ?, [[[id, name, …], [seconds when access was given], …], …], …] */
const dataSchema = z
  .tuple([
    z.unknown(),
    z.unknown(),
    z.tuple([z.tuple([z.unknown(), z.tuple([z.int().positive()])]).rest(z.unknown())]).rest(z.unknown()),
  ])
  .rest(z.unknown());

/** The page of one connected app. Google shows there when access was given; it does not show when it was last used. */
export class AppDetailsPageParser {
  /** Milliseconds since the epoch, or null when the page does not say. */
  static parseConnectedAt(html: string): number | null {
    for (const block of PageData.blocks(load(html))) {
      const data = dataSchema.safeParse(block);
      if (data.success) return data.data[2][0][1][0] * 1000;
    }
    return null;
  }
}
