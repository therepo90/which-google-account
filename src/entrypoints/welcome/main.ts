import { CLAIM_RESULT, ClaimClient } from '../../claim-client.ts';
import type { ClaimResult } from '../../claim-client.ts';
import { LastPicks } from '../../last-picks.ts';
import { startAccountExample } from '../../ui/account-example.ts';
import { byId } from '../../ui/dom.ts';

const API_URL: string = import.meta.env.WXT_API_URL ?? 'https://apiremoveannoyance.idontknowhatimdoing.com';
const CLAIM_MESSAGE: Record<ClaimResult, string> = {
  [CLAIM_RESULT.CLAIMED]: '',
  [CLAIM_RESULT.UNKNOWN_CODE]: 'This code is not on the list. Check it against the post and try again.',
  [CLAIM_RESULT.CODE_USED]: 'Someone has already used this code. Try another one from the post.',
  [CLAIM_RESULT.ADDRESS_USED]: 'A free copy was already claimed from your network. One copy per network.',
  [CLAIM_RESULT.TOO_MANY]: 'Too many tries. Wait an hour and try again.',
  [CLAIM_RESULT.UNAVAILABLE]: 'The server did not answer. Your code is not used up; try again in a moment.',
};

startAccountExample();

const claims = new ClaimClient(
  `${API_URL}/api/which-google-account/claims`,
  chrome.runtime.getManifest().version,
  localStorage,
  (url, init) => fetch(url, init),
);
const claimButton = byId<HTMLButtonElement>('claim-button');

function showClaimed(): void {
  byId('claim-form').hidden = claims.isClaimed;
  byId('claimed').hidden = !claims.isClaimed;
}

async function claim(): Promise<void> {
  claimButton.disabled = true;
  byId('claim-error').textContent = CLAIM_MESSAGE[await claims.claim(byId<HTMLInputElement>('code').value)];
  claimButton.disabled = false;
  showClaimed();
}

byId<HTMLFormElement>('claim-form').addEventListener('submit', (event) => {
  event.preventDefault();
  void claim();
});
showClaimed();

const lastPicks = new LastPicks(chrome.storage.local);
byId('forget').addEventListener('click', () => {
  void lastPicks.forgetAll().then(() => {
    byId('forgotten').textContent = 'Forgotten.';
  });
});
