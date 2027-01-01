import { CLAIM_CODE_HASHES } from '../../claim-code-hashes.ts';
import { ClaimCodes } from '../../claim-codes.ts';

interface ExampleAccount {
  readonly name: string;
  readonly email: string;
  readonly color: string;
  readonly isConnected: boolean;
}

const ACCOUNTS: readonly ExampleAccount[] = [
  { name: 'Alex Kim', email: 'alex.kim@example.com', color: '#7b4bb7', isConnected: false },
  { name: 'Alex (work)', email: 'alex@studio.example', color: '#b2552b', isConnected: false },
  { name: 'alexk_old', email: 'alexk.old@example.com', color: '#2f6fb0', isConnected: true },
];
const WRONG_PICKS = [
  'Welcome to Recipe Box! Your new account is empty. Wrong one.',
  'Another empty account. You now have one more Recipe Box than you need.',
  'Still not it. Your saved recipes are somewhere else.',
];

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`#${id} is missing in welcome/index.html`);
  return element as T;
}

function textElement(tag: string, className: string, text: string): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

const memory = byId<HTMLInputElement>('memory');
const outcome = byId('outcome');
let wrongPicks = 0;

function showOutcome(text: string, className = ''): void {
  outcome.textContent = text;
  outcome.className = className;
}

function pick({ isConnected }: ExampleAccount): void {
  if (isConnected) {
    showOutcome(memory.checked ? 'Right on the first try. Your recipes are here.' : 'Found it! Pure luck.', 'right');
    return;
  }
  showOutcome(WRONG_PICKS[wrongPicks++ % WRONG_PICKS.length] ?? '', 'wrong');
}

const badges = ACCOUNTS.map((account) => {
  const badge = textElement('span', 'badge', '');
  const details = textElement('span', 'account', account.name);
  details.append(textElement('small', '', account.email), badge);
  const avatar = textElement('span', 'avatar', account.name.charAt(0).toUpperCase());
  avatar.style.background = account.color;
  avatar.ariaHidden = 'true';
  const button = document.createElement('button');
  button.type = 'button';
  button.append(avatar, details);
  button.addEventListener('click', () => pick(account));
  const item = document.createElement('li');
  item.append(button);
  byId('accounts').append(item);
  return { badge, account };
});

memory.addEventListener('change', () => {
  for (const { badge, account } of badges) {
    badge.textContent = memory.checked ? (account.isConnected ? '✔ Connected to Recipe Box' : 'No connection found') : '';
    badge.classList.toggle('connected', memory.checked && account.isConnected);
  }
  showOutcome(memory.checked ? 'Now try again.' : 'Go on, pick the one you used last year.');
});

const codes = new ClaimCodes(CLAIM_CODE_HASHES, localStorage);
const claimError = byId('claim-error');

function showClaimed(): void {
  byId('claim-form').hidden = codes.isClaimed;
  byId('claimed').hidden = !codes.isClaimed;
}

byId<HTMLFormElement>('claim-form').addEventListener('submit', (event) => {
  event.preventDefault();
  void codes.claim(byId<HTMLInputElement>('code').value).then((isValid) => {
    claimError.textContent = isValid ? '' : 'This code is not on the list. Check it against the post and try again.';
    showClaimed();
  });
});
showClaimed();
