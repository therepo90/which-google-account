import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AccountChecker } from './account-checker.ts';
import { CONNECTION_STATUS } from './connections.models.ts';
import { appDetailsHtml, connectionsHtml } from './testing/connections-html.ts';

const ORIGIN = 'https://myaccount.google.com';
const CONFIG = { origin: ORIGIN, timeoutMs: 1_000, maxAccounts: 10, batchSize: 2, maxDetails: 3 };
const ANN = 'ann@example.com';
const BOB = 'bob@example.com';

function page(finalUrl: string, html: string): Response {
  const response = new Response(html);
  Object.defineProperty(response, 'url', { value: finalUrl });
  return response;
}

function checkerWith(pages: Record<string, () => Response>): AccountChecker {
  return new AccountChecker(async (url) => {
    const respond = pages[new URL(url).pathname];
    if (!respond) throw new TypeError('Failed to fetch');
    return respond();
  }, CONFIG);
}

describe('AccountChecker', () => {
  it('maps the lists to accounts by e-mail, not by order', async () => {
    const checker = checkerWith({
      '/u/0/connections': () => page(`${ORIGIN}/u/0/connections?pli=1`, connectionsHtml(BOB, ['Canva'])),
      '/u/1/connections': () => page(`${ORIGIN}/u/1/connections`, connectionsHtml(ANN, ['Reddit'])),
    });
    const result = await checker.checkApp('Canva', null, [ANN, BOB]);
    assert.deepEqual(result.map(({ status }) => status), [CONNECTION_STATUS.NOT_FOUND, CONNECTION_STATUS.CONNECTED]);
  });

  it('returns unknown when the account is signed out or its read fails', async () => {
    const checker = checkerWith({
      '/u/0/connections': () => page('https://accounts.google.com/signin', '<html></html>'),
    });
    const result = await checker.checkApp('Canva', null, [ANN, BOB]);
    assert.deepEqual(result.map(({ status }) => status), [CONNECTION_STATUS.UNKNOWN, CONNECTION_STATUS.UNKNOWN]);
  });

  it('lists every readable account for a site, also past the first batch', async () => {
    const list = (index: number, email: string) => () =>
      page(`${ORIGIN}/u/${index}/connections`, connectionsHtml(email, ['Canva'], { Canva: 'https://www.canva.com' }));
    const checker = checkerWith({
      '/u/0/connections': list(0, ANN),
      '/u/1/connections': () => page('https://accounts.google.com/signin', '<html></html>'),
      '/u/2/connections': list(2, BOB),
      '/u/3/connections': list(0, ANN),
      '/u/0/linkedapps/overview/ID0': () => page(`${ORIGIN}/u/0/linkedapps/overview/ID0`, appDetailsHtml(1_790_000_000)),
    });
    const result = await checker.checkSite('www.canva.com', null);
    assert.deepEqual(result, [
      { email: ANN, status: CONNECTION_STATUS.CONNECTED, matchedNames: ['Canva'], connectedAt: 1_790_000_000_000, lastPickedAt: null },
      // Its details page cannot be read: the connection stays, only the date is missing.
      { email: BOB, status: CONNECTION_STATUS.CONNECTED, matchedNames: ['Canva'], connectedAt: null, lastPickedAt: null },
    ]);
  });

  it('ignores the list of another account when the index does not exist', async () => {
    const first = () => page(`${ORIGIN}/u/0/connections`, connectionsHtml(ANN, ['Canva']));
    const result = await checkerWith({ '/u/0/connections': first, '/u/1/connections': first }).checkApp('Canva', null, [ANN, BOB]);
    assert.deepEqual(result.map(({ status }) => status), [CONNECTION_STATUS.CONNECTED, CONNECTION_STATUS.UNKNOWN]);
  });
});
