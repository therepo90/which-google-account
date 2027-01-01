import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ClientId } from './client-id.ts';

describe('ClientId', () => {
  it('reads the project number of new and old client ids', () => {
    assert.equal(ClientId.projectNumber('606447380154-abc123.apps.googleusercontent.com'), '606447380154');
    assert.equal(ClientId.projectNumber('606447380154.apps.googleusercontent.com'), '606447380154');
  });

  it('returns null for anything else', () => {
    assert.deepEqual(['', 'my-app', null, 5].map((value) => ClientId.projectNumber(value)), [null, null, null, null]);
  });
});
