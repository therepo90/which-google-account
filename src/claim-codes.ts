const CLAIMED_KEY = 'claimed';

/** Checks a free-copy code against the hashes shipped with the extension. Offline, so a code is not limited to one person. */
export class ClaimCodes {
  public constructor(
    private readonly hashes: readonly string[],
    private readonly storage: Pick<Storage, 'getItem' | 'setItem'>,
  ) {}

  public get isClaimed(): boolean {
    return this.storage.getItem(CLAIMED_KEY) !== null;
  }

  public async claim(code: string): Promise<boolean> {
    if (!this.hashes.includes(await ClaimCodes.hash(code))) return false;
    this.storage.setItem(CLAIMED_KEY, new Date().toISOString());
    return true;
  }

  static async hash(code: string): Promise<string> {
    const bytes = new TextEncoder().encode(code.trim().toUpperCase());
    return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex();
  }
}
