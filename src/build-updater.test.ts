import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BuildUpdater } from './build-updater.ts';

describe('BuildUpdater', () => {
  it('reports a newer build on disk', async () => {
    assert.equal(await new BuildUpdater('1', async () => ({ buildId: '2' })).isOutdated(), true);
  });

  it('reports nothing when the build is the same', async () => {
    assert.equal(await new BuildUpdater('1', async () => ({ buildId: '1' })).isOutdated(), false);
  });

  it('reports nothing when the file cannot be read', async () => {
    const updater = new BuildUpdater('1', () => Promise.reject(new TypeError('Failed to fetch')));
    assert.equal(await updater.isOutdated(), false);
  });
});
