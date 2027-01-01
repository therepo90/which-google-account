import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ConnectionsPageParser } from './connections-page.parser.ts';
import { connectionsHtml } from './testing/connections-html.ts';

const ANN = 'ann@example.com';

describe('ConnectionsPageParser', () => {
  it('reads the owner and the app names', () => {
    const page = ConnectionsPageParser.parse(connectionsHtml(ANN, ['Canva', 'Q&amp;A Site']));
    assert.equal(page?.email, ANN);
    assert.deepEqual(page.apps.map(({ name }) => name), ['Canva', 'Q&A Site']);
  });

  it('reads the home pages from the data of the page', () => {
    const page = ConnectionsPageParser.parse(connectionsHtml(ANN, ['Canva', 'Shop'], { Canva: 'https://www.canva.com' }));
    assert.deepEqual(page?.apps, [
      { name: 'Canva', homeHost: 'www.canva.com', detailsUrl: 'linkedapps/overview/ID0' },
      { name: 'Shop', homeHost: null, detailsUrl: 'linkedapps/overview/ID1' },
    ]);
  });

  it('keeps the names when the data of the page does not fit the visible rows', () => {
    const html = connectionsHtml(ANN, ['Canva'], { Canva: 'https://www.canva.com' });
    const page = ConnectionsPageParser.parse(html.replace('</body>', '<a data-provider-index=1>Shop</a></body>'));
    assert.deepEqual(page?.apps, [
      { name: 'Canva', homeHost: null, detailsUrl: 'linkedapps/overview/ID0' },
      { name: 'Shop', homeHost: null, detailsUrl: null },
    ]);
  });

  it('returns null when the owner is not shown', () => {
    assert.equal(ConnectionsPageParser.parse(connectionsHtml('', ['Canva'])), null);
  });

  it('returns null when there are no rows (unexpected markup)', () => {
    assert.equal(ConnectionsPageParser.parse(connectionsHtml(ANN, [])), null);
  });
});
