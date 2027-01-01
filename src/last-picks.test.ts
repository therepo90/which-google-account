import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CONNECTION_STATUS } from './connections.models.ts';
import type { AccountConnection } from './connections.models.ts';
import { LastPicks } from './last-picks.ts';
import { MemoryStorage } from './testing/memory-storage.ts';

const ANN: AccountConnection = {
  email: 'ann@example.com',
  status: CONNECTION_STATUS.CONNECTED,
  matchedNames: ['Canva'],
  connectedAt: null,
  lastPickedAt: null,
};
const BOB: AccountConnection = { ...ANN, email: 'bob@example.com' };

describe('LastPicks', () => {
  it('gives the last time an account was picked for the app', async () => {
    const picks = new LastPicks(new MemoryStorage());
    await picks.remember('Canva', 'Ann@example.com', 1);
    await picks.remember('canva ', 'ann@example.com', 2);
    await picks.remember('Reddit', 'bob@example.com', 3);
    assert.deepEqual((await picks.addTo([ANN, BOB])).map(({ lastPickedAt }) => lastPickedAt), [2, null]);
  });

  it('forgets everything on request', async () => {
    const picks = new LastPicks(new MemoryStorage());
    await picks.remember('Canva', ANN.email, 1);
    await picks.forgetAll();
    assert.deepEqual((await picks.addTo([ANN])).map(({ lastPickedAt }) => lastPickedAt), [null]);
  });

  it('starts empty when the stored data is broken', async () => {
    const storage = new MemoryStorage();
    await storage.set({ lastPicks: 'broken' });
    assert.deepEqual((await new LastPicks(storage).addTo([ANN])).map(({ lastPickedAt }) => lastPickedAt), [null]);
  });
});
