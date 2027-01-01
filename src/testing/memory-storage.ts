import type { KeyValueStorage } from '../last-picks.ts';

/** Stands in for chrome.storage.local. */
export class MemoryStorage implements KeyValueStorage {
  private readonly items = new Map<string, unknown>();

  public async get(key: string): Promise<Record<string, unknown>> {
    return this.items.has(key) ? { [key]: this.items.get(key) } : {};
  }

  public async set(items: Record<string, unknown>): Promise<void> {
    for (const [key, value] of Object.entries(items)) this.items.set(key, value);
  }

  public async remove(key: string): Promise<void> {
    this.items.delete(key);
  }
}
