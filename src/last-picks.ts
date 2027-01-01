import { z } from 'zod';
import type { AccountConnection } from './connections.models.ts';

const STORAGE_KEY = 'lastPicks';
/** App name -> e-mail -> when it was picked (milliseconds since the epoch). */
const picksSchema = z.record(z.string(), z.record(z.string(), z.number()));
type Picks = z.infer<typeof picksSchema>;

export interface KeyValueStorage {
  get(key: string): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(key: string): Promise<void>;
}

/** Remembers, only in this browser, when an account was picked for an app in Google's account chooser. */
export class LastPicks {
  public constructor(private readonly storage: KeyValueStorage) {}

  public async remember(appName: string, email: string, time: number): Promise<void> {
    const picks = await this.read();
    const key = LastPicks.key(appName);
    await this.storage.set({ [STORAGE_KEY]: { ...picks, [key]: { ...picks[key], [email.toLowerCase()]: time } } });
  }

  public async addTo(accounts: readonly AccountConnection[]): Promise<AccountConnection[]> {
    const picks = await this.read();
    return accounts.map((account) => {
      const times = account.matchedNames
        .map((name) => picks[LastPicks.key(name)]?.[account.email.toLowerCase()])
        .filter((time) => time !== undefined);
      return { ...account, lastPickedAt: times.length > 0 ? Math.max(...times) : null };
    });
  }

  public async forgetAll(): Promise<void> {
    await this.storage.remove(STORAGE_KEY);
  }

  private async read(): Promise<Picks> {
    const stored = picksSchema.safeParse((await this.storage.get(STORAGE_KEY))[STORAGE_KEY]);
    return stored.success ? stored.data : {};
  }

  private static key(appName: string): string {
    return appName.trim().toLowerCase();
  }
}
