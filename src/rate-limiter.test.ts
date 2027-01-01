import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RateLimiter } from './rate-limiter.ts';

describe('RateLimiter', () => {
  it('refuses calls over the limit until the window has passed, for each key apart', () => {
    let time = 0;
    const limiter = new RateLimiter<number>(2, 100, () => time);
    assert.deepEqual([1, 1, 1, 2].map((key) => limiter.isAllowed(key)), [true, true, false, true]);
    time = 100;
    assert.equal(limiter.isAllowed(1), true);
  });
});
