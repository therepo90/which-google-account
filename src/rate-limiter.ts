/** Allows a number of calls per key in a time window. Keeps the times in memory only. */
export class RateLimiter<Key> {
  private readonly calls = new Map<Key, number[]>();

  public constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  public isAllowed(key: Key): boolean {
    const time = this.now();
    const recent = (this.calls.get(key) ?? []).filter((call) => time - call < this.windowMs);
    const isAllowed = recent.length < this.limit;
    this.calls.set(key, isAllowed ? [...recent, time] : recent);
    return isAllowed;
  }
}
