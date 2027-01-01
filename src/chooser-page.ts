import { ConnectionText, STATUS_COLOR } from './connection-text.ts';
import { CONNECTION_STATUS } from './connections.models.ts';
import type { AccountConnection } from './connections.models.ts';

const APP_SELECTOR = '[data-app-name]';
const ACCOUNT_SELECTOR = '[data-identifier]';
const BADGE_ATTRIBUTE = 'data-which-google-account';

/** Reads Google's account chooser and adds a badge to each account. Never clicks or changes anything else. */
export class ChooserPage {
  public constructor(private readonly document: Document) {}

  public readAppName(): string | null {
    return this.document.querySelector(APP_SELECTOR)?.getAttribute('data-app-name')?.trim() || null;
  }

  public readEmails(): string[] {
    const emails = this.accountRows().map((row) => row.getAttribute('data-identifier') ?? '');
    return [...new Set(emails.filter((email) => email.includes('@')))];
  }

  /** The account the user clicked, or null for any other place. */
  public emailAt(target: EventTarget | null): string | null {
    const row = target instanceof this.document.defaultView!.Element ? target.closest(ACCOUNT_SELECTOR) : null;
    return row?.getAttribute('data-identifier') ?? null;
  }

  public showNotice(text: string): void {
    for (const row of this.accountRows()) this.setBadge(row, text, STATUS_COLOR[CONNECTION_STATUS.UNKNOWN]);
  }

  public showResults(results: readonly AccountConnection[]): void {
    for (const row of this.accountRows()) {
      const result = results.find(({ email }) => email === row.getAttribute('data-identifier'));
      if (result) this.setBadge(row, ConnectionText.of(result), STATUS_COLOR[result.status]);
    }
  }

  private accountRows(): Element[] {
    return [...this.document.querySelectorAll(ACCOUNT_SELECTOR)];
  }

  private setBadge(row: Element, text: string, color: string): void {
    let badge = row.querySelector<HTMLElement>(`[${BADGE_ATTRIBUTE}]`);
    if (!badge) {
      badge = this.document.createElement('div');
      badge.setAttribute(BADGE_ATTRIBUTE, '');
      badge.style.cssText = 'font-size:12px;font-weight:500;line-height:16px;padding-top:2px;white-space:pre-line';
      const emailLine = row.querySelector('[data-email]');
      if (emailLine) emailLine.after(badge);
      else row.append(badge);
    }
    // The page is observed for changes, so writing an unchanged text would loop forever.
    if (badge.textContent === text) return;
    badge.textContent = text;
    badge.style.color = color;
  }
}
