import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseHTML } from 'linkedom';
import { ChooserPage } from './chooser-page.ts';
import { CONNECTION_STATUS } from './connections.models.ts';

const HTML = `<html><body><button data-app-name="Canva">Canva</button><ul>
  <li><div role="link" data-identifier="ann@example.com"><div data-email="ann@example.com">Ann</div></div></li>
  <li><div role="link" data-identifier="bob@example.com"><div data-email="bob@example.com">Bob</div></div></li>
</ul></body></html>`;

describe('ChooserPage', () => {
  it('reads the app name and each account once', () => {
    const page = new ChooserPage(parseHTML(HTML).document);
    assert.equal(page.readAppName(), 'Canva');
    assert.deepEqual(page.readEmails(), ['ann@example.com', 'bob@example.com']);
  });

  it('replaces the loading badge with the result', () => {
    const { document } = parseHTML(HTML);
    const page = new ChooserPage(document);
    page.showNotice('Checking…');
    page.showResults([
      { email: 'ann@example.com', status: CONNECTION_STATUS.CONNECTED, matchedNames: ['Canva'], connectedAt: Date.UTC(2026, 9, 2, 12), lastPickedAt: Date.UTC(2026, 11, 24, 12) },
      { email: 'bob@example.com', status: CONNECTION_STATUS.UNKNOWN, matchedNames: [], connectedAt: null, lastPickedAt: null },
    ]);
    const badges = [...document.querySelectorAll('[data-which-google-account]')].map((badge) => badge.textContent);
    assert.deepEqual(badges, ['✔ Connected to Canva since 2\u00A0Oct\u00A02026\nLast picked 24\u00A0Dec\u00A02026', 'Unknown: could not read this account']);
  });

  it('puts the badge right under the e-mail', () => {
    const { document } = parseHTML(HTML);
    new ChooserPage(document).showNotice('Checking…');
    assert.equal(document.querySelector('[data-email]')?.nextElementSibling?.textContent, 'Checking…');
  });

  it('tells which account was clicked, also on a part of its row', () => {
    const { document } = parseHTML(HTML);
    const page = new ChooserPage(document);
    assert.equal(page.emailAt(document.querySelector('[data-email]')), 'ann@example.com');
    assert.equal(page.emailAt(document.querySelector('button')), null);
  });

  it('finds no app on other Google pages', () => {
    const page = new ChooserPage(parseHTML('<html><body></body></html>').document);
    assert.equal(page.readAppName(), null);
    assert.deepEqual(page.readEmails(), []);
  });
});
