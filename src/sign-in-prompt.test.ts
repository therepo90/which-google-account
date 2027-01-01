import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PROMPT_STATE, SignInPrompt } from './sign-in-prompt.ts';

const GOOGLE = { identity: { providers: [{ configURL: 'https://accounts.google.com/gsi/fedcm.json', clientId: '1' }] } };

describe('SignInPrompt', () => {
  it('recognises only a visible request to Google', () => {
    const other = { identity: { providers: [{ configURL: 'https://accounts.google.com.evil.test/x.json' }] } };
    const cases = [GOOGLE, { ...GOOGLE, mediation: 'silent' }, other, { password: true }, undefined, { identity: {} }, { identity: { providers: [null] } }];
    assert.deepEqual(cases.map((options) => SignInPrompt.isGoogle(options)), [true, false, false, false, false, false, false]);
  });

  it('reports open and closed, and passes the failure on to the site', async () => {
    const states: string[] = [];
    const failure = new Error('dismissed');
    const get = SignInPrompt.wrap(() => Promise.reject(failure), (state) => states.push(state));
    await assert.rejects(get(GOOGLE as CredentialRequestOptions), failure);
    assert.deepEqual(states, [PROMPT_STATE.OPEN, PROMPT_STATE.CLOSED]);
  });

  it('stays open while the first request waits, when the browser refuses further ones (investing.com asks three times)', async () => {
    const states: string[] = [];
    const first = Promise.withResolvers<Credential | null>();
    const answers = [first.promise, Promise.reject(new Error('Only one request')), Promise.reject(new Error('Only one request'))];
    const get = SignInPrompt.wrap(() => answers.shift() ?? Promise.resolve(null), (state) => states.push(state));

    const waiting = get(GOOGLE as CredentialRequestOptions);
    await assert.rejects(get(GOOGLE as CredentialRequestOptions));
    await assert.rejects(get(GOOGLE as CredentialRequestOptions));
    assert.deepEqual(states, [PROMPT_STATE.OPEN]);

    first.resolve(null);
    await waiting;
    assert.deepEqual(states, [PROMPT_STATE.OPEN, PROMPT_STATE.CLOSED]);
  });

  it('stays quiet for other requests', async () => {
    const states: string[] = [];
    await SignInPrompt.wrap(() => Promise.resolve(null), (state) => states.push(state))({ password: true } as never);
    assert.deepEqual(states, []);
  });
});
