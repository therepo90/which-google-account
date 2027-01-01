import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLAIM_RESULT, ClaimClient } from './claim-client.ts';

class FakeLocalStorage {
  private readonly items = new Map<string, string>();
  public getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  public setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
}

function setUp(status: number | null, body: object = {}) {
  const requests: RequestInit[] = [];
  const client = new ClaimClient('https://api.test/claims', '1.0.0', new FakeLocalStorage(), async (_url, init) => {
    requests.push(init);
    if (status === null) throw new TypeError('Failed to fetch');
    return Response.json(body, { status });
  });
  return { client, requests };
}

describe('ClaimClient', () => {
  it('claims a code and remembers it', async () => {
    const { client, requests } = setUp(201);
    assert.equal(await client.claim(' wga-aaaa-bbbb '), CLAIM_RESULT.CLAIMED);
    assert.equal(client.isClaimed, true);
    assert.deepEqual(JSON.parse(String(requests[0]?.body)), { code: 'WGA-AAAA-BBBB', version: '1.0.0' });
  });

  it('keeps one installation id for all requests', async () => {
    const { client, requests } = setUp(404);
    await client.claim('A');
    await client.claim('B');
    const ids = requests.map(({ headers }) => new Headers(headers).get('x-installation-id'));
    assert.ok(ids[0]);
    assert.equal(ids[0], ids[1]);
  });

  const refusals = [
    { status: 404, result: CLAIM_RESULT.UNKNOWN_CODE },
    { status: 409, body: { reason: 'code-used' }, result: CLAIM_RESULT.CODE_USED },
    { status: 409, body: { reason: 'ip-used' }, result: CLAIM_RESULT.ADDRESS_USED },
    { status: 429, result: CLAIM_RESULT.TOO_MANY },
    { status: 503, result: CLAIM_RESULT.UNAVAILABLE },
    { status: null, result: CLAIM_RESULT.UNAVAILABLE },
  ];
  for (const { status, body, result } of refusals) {
    it(`returns ${result} when the answer is ${status ?? 'missing'}`, async () => {
      const { client } = setUp(status, body);
      assert.equal(await client.claim('WGA-AAAA-BBBB'), result);
      assert.equal(client.isClaimed, false);
    });
  }
});
