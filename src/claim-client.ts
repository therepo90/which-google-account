export const CLAIM_RESULT = {
  CLAIMED: 'claimed',
  UNKNOWN_CODE: 'unknown-code',
  CODE_USED: 'code-used',
  ADDRESS_USED: 'address-used',
  TOO_MANY: 'too-many',
  UNAVAILABLE: 'unavailable',
} as const;
export type ClaimResult = (typeof CLAIM_RESULT)[keyof typeof CLAIM_RESULT];

const CLAIMED_KEY = 'claimed';
const INSTALLATION_KEY = 'installationId';
const TIMEOUT_MS = 15_000;
const HTTP_CONFLICT = 409;
const IP_USED_REASON = 'ip-used';
const RESULT_BY_HTTP_STATUS: Readonly<Record<number, ClaimResult>> = {
  200: CLAIM_RESULT.CLAIMED,
  201: CLAIM_RESULT.CLAIMED,
  400: CLAIM_RESULT.UNKNOWN_CODE,
  404: CLAIM_RESULT.UNKNOWN_CODE,
  429: CLAIM_RESULT.TOO_MANY,
};

/** Claims a free copy with a code. Sends the code, a random id of this installation and the version: nothing else. */
export class ClaimClient {
  public constructor(
    private readonly url: string,
    private readonly version: string,
    private readonly storage: Pick<Storage, 'getItem' | 'setItem'>,
    private readonly fetch: (url: string, init: RequestInit) => Promise<Response>,
  ) {}

  public get isClaimed(): boolean {
    return this.storage.getItem(CLAIMED_KEY) !== null;
  }

  public async claim(code: string): Promise<ClaimResult> {
    try {
      const response = await this.fetch(this.url, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'content-type': 'application/json', 'x-installation-id': this.installationId() },
        body: JSON.stringify({ code: code.trim().toUpperCase(), version: this.version }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const result = await ClaimClient.resultOf(response);
      if (result === CLAIM_RESULT.CLAIMED) this.storage.setItem(CLAIMED_KEY, new Date().toISOString());
      return result;
    } catch (error) {
      console.warn('[which-google-account] claim failed', error);
      return CLAIM_RESULT.UNAVAILABLE;
    }
  }

  private static async resultOf(response: Response): Promise<ClaimResult> {
    if (response.status !== HTTP_CONFLICT) return RESULT_BY_HTTP_STATUS[response.status] ?? CLAIM_RESULT.UNAVAILABLE;
    const { reason } = (await response.json()) as { reason?: unknown };
    return reason === IP_USED_REASON ? CLAIM_RESULT.ADDRESS_USED : CLAIM_RESULT.CODE_USED;
  }

  private installationId(): string {
    const stored = this.storage.getItem(INSTALLATION_KEY);
    if (stored !== null) return stored;
    const created = crypto.randomUUID();
    this.storage.setItem(INSTALLATION_KEY, created);
    return created;
  }
}
