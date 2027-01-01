import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ClaimCodes } from './claim-codes.ts';

async function codesWith(code: string): Promise<ClaimCodes> {
  const values = new Map<string, string>();
  return new ClaimCodes([await ClaimCodes.hash(code)], {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
  });
}

describe('ClaimCodes', () => {
  it('accepts a listed code in any case and remembers it', async () => {
    const codes = await codesWith('SSO-AAAA-BBBB');
    assert.equal(await codes.claim(' sso-aaaa-bbbb '), true);
    assert.equal(codes.isClaimed, true);
  });

  it('refuses any other code', async () => {
    const codes = await codesWith('SSO-AAAA-BBBB');
    assert.equal(await codes.claim('SSO-AAAA-CCCC'), false);
    assert.equal(codes.isClaimed, false);
  });
});
