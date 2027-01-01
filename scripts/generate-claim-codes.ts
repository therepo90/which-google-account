import { randomInt } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { ClaimCodes } from '../src/claim-codes.ts';

const COUNT = 200;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0, 1: easy to copy by hand
const CODES_FILE = 'claim-codes.txt';
const HASHES_FILE = 'src/claim-code-hashes.ts';

const part = (): string => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
const codes = new Set<string>();
while (codes.size < COUNT) codes.add(`SSO-${part()}-${part()}`);

// "wx": never overwrite codes that may already be published.
await writeFile(CODES_FILE, [...codes, ''].join('\n'), { flag: 'wx' });
const hashes = await Promise.all([...codes].map((code) => ClaimCodes.hash(code)));
const lines = hashes.sort().map((hash) => `  '${hash}',`);
await writeFile(
  HASHES_FILE,
  `/** SHA-256 of the free-copy codes, written by scripts/generate-claim-codes.ts. */\nexport const CLAIM_CODE_HASHES: readonly string[] = [\n${lines.join('\n')}\n];\n`,
);
console.log(`✔ ${COUNT} codes in ${CODES_FILE} (not in git), their hashes in ${HASHES_FILE}`);
