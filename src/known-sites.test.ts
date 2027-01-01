import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parse } from 'tldts';
import { KNOWN_SITES } from './known-sites.ts';

const domains = KNOWN_SITES.flatMap((site) => site.domains);

describe('KNOWN_SITES', () => {
  it('has at least 500 sites, each with a name and a domain', () => {
    assert.ok(KNOWN_SITES.length >= 500);
    assert.ok(KNOWN_SITES.every((site) => site.names.length > 0 && site.domains.length > 0));
  });

  it('has each domain once, without a subdomain', () => {
    assert.equal(new Set(domains).size, domains.length);
    assert.deepEqual(domains.filter((domain) => parse(domain).domain !== domain), []);
  });
});
