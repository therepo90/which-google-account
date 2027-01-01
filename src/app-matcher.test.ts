import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppMatcher } from './app-matcher.ts';
import { CONNECTION_STATUS } from './connections.models.ts';

const { CONNECTED, PROBABLE, NOT_FOUND, UNKNOWN } = CONNECTION_STATUS;

describe('AppMatcher', () => {
  const names = [
    { name: 'the same name', app: 'Canva', list: ['Reddit', 'Canva'], status: CONNECTED },
    { name: 'another case and spacing', app: ' canva ', list: ['Canva'], status: CONNECTED },
    { name: 'a name listed twice', app: 'Shop', list: ['Shop', 'Shop'], status: PROBABLE },
    { name: 'a bare domain', app: 'auth0.com', list: ['auth0.com'], status: PROBABLE },
    { name: 'a longer name', app: 'TikTok', list: ['TikTok - Videos'], status: PROBABLE },
    { name: 'a name that only shares letters', app: 'Canva', list: ['Canvas'], status: NOT_FOUND },
    { name: 'no app name', app: '', list: ['Canva'], status: UNKNOWN },
  ];
  for (const { name, app, list, status } of names) {
    it(`matchName returns ${status} when there is ${name}`, () => {
      const apps = list.map((appName) => ({ name: appName, homeHost: null, detailsUrl: null }));
      assert.equal(AppMatcher.matchName(app, apps).status, status);
    });
  }

  const sites = [
    { name: 'its home page', host: 'www.canva.com', app: 'Canva', homeHost: 'www.canva.com', status: CONNECTED },
    { name: 'a home page on another subdomain', host: 'app.shop.co.uk', app: 'X', homeHost: 'shop.co.uk', status: CONNECTED },
    { name: 'another site of a shared suffix', host: 'a.github.io', app: 'X', homeHost: 'b.github.io', status: NOT_FOUND },
    { name: 'the name of the site', host: 'small-shop.com', app: 'Small-Shop', homeHost: 'big-owner.com', status: PROBABLE },
    { name: 'a known name of the site', host: 'chatgpt.com', app: 'ChatGPT', homeHost: 'openai.com', status: CONNECTED },
    { name: 'another app of a known owner', host: 'chatgpt.com', app: 'Sora', homeHost: 'openai.com', status: PROBABLE },
    { name: 'a site that is also a shared suffix', host: 'carrd.co', app: 'Carrd', homeHost: null, status: CONNECTED },
    { name: 'a name of more words', host: 'stock-analysis.com', app: 'Stock Analysis', homeHost: null, status: PROBABLE },
    { name: 'a name that starts with it', host: 'claude.ai', app: 'Claude for Work', homeHost: null, status: PROBABLE },
    { name: 'the domain as the name', host: 'login.seznam.cz', app: 'seznam.cz', homeHost: null, status: CONNECTED },
    { name: 'the domain as the name of an unknown site', host: 'a.some-shop.pl', app: 'some-shop.pl', homeHost: null, status: PROBABLE },
    { name: 'an unrelated app', host: 'www.canva.com', app: 'Canvas', homeHost: 'canvas.net', status: NOT_FOUND },
    { name: 'no domain', host: 'localhost', app: 'Canva', homeHost: null, status: UNKNOWN },
  ];
  for (const { name, host, app, homeHost, status } of sites) {
    it(`matchSite returns ${status} when there is ${name}`, () => {
      assert.equal(AppMatcher.matchSite(host, [{ name: app, homeHost, detailsUrl: null }]).status, status);
    });
  }

  const details = (projectNumber: string, connectedAt = 1) => ({ connectedAt, projectNumbers: [projectNumber] });
  const shared = { status: PROBABLE, matchedNames: ['auth0.com'] };

  it('confirm picks the app with the same project number out of apps with one name', () => {
    const candidates = [
      { name: 'auth0.com', details: details('11', 5) },
      { name: 'auth0.com', details: details('22', 3) },
    ];
    assert.deepEqual(AppMatcher.confirm(shared, candidates, '22'), { ...shared, status: CONNECTED, connectedAt: 3 });
  });

  it('confirm rejects a shared domain when all its apps have other numbers', () => {
    const candidates = [{ name: 'auth0.com', details: details('11') }];
    assert.equal(AppMatcher.confirm(shared, candidates, '22').status, NOT_FOUND);
  });

  it('confirm keeps the match when a page could not be read or the number is not known', () => {
    const unread = [{ name: 'auth0.com', details: null }];
    assert.equal(AppMatcher.confirm(shared, unread, '22').status, PROBABLE);
    assert.equal(AppMatcher.confirm(shared, [{ name: 'auth0.com', details: details('11') }], null).status, PROBABLE);
  });

  it('confirm is not sure about an app with the same name and another number, which may only pretend', () => {
    const canva = { status: CONNECTED, matchedNames: ['Canva'] };
    assert.equal(AppMatcher.confirm(canva, [{ name: 'Canva', details: details('11') }], '22').status, PROBABLE);
  });
});
