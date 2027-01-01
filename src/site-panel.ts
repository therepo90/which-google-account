import { ConnectionText, STATUS_COLOR } from './connection-text.ts';
import type { AccountConnection } from './connections.models.ts';

// Chrome draws its sign-in window over the top right corner of the page, about 380 px wide.
const BROWSER_WINDOW_SPACE_PX = 410;
const PANEL_WIDTH_PX = 300;
const BELOW_BROWSER_WINDOW_PX = 320;

// The page can measure the host element and ask what is under a point: both would tell it how long the list is.
const HOST_STYLE = 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;pointer-events:none';
const PANEL_STYLE =
  `position:fixed;user-select:none;box-sizing:border-box;width:${PANEL_WIDTH_PX}px;padding:12px 16px;border-radius:12px;background:#fff;color:#1f1f1f;` +
  'box-shadow:0 2px 12px rgba(0,0,0,.35);font:13px/18px system-ui,sans-serif;text-align:left';
const HEADER_STYLE = 'display:flex;justify-content:space-between;font-weight:600';
const CLOSE_STYLE = 'all:unset;cursor:pointer;padding:0 4px;pointer-events:auto';
const ROW_STYLE = 'margin-top:8px;overflow-wrap:anywhere';

export const PANEL_POSITION = { BESIDE_BROWSER_WINDOW: 'beside-browser-window', CORNER: 'corner' } as const;
export type PanelPosition = (typeof PANEL_POSITION)[keyof typeof PANEL_POSITION];

/**
 * A panel next to the browser's sign-in window, which an extension cannot write into.
 * It shows the owner's e-mails on a foreign page, so it lives in a closed shadow root that the page cannot read.
 */
export class SitePanel {
  private host: HTMLElement | null = null;
  private content: HTMLElement | null = null;

  public constructor(
    private readonly window: Window,
    private readonly siteName: string,
  ) {}

  public get isVisible(): boolean {
    return this.host !== null;
  }

  public showNotice(text: string, position: PanelPosition = PANEL_POSITION.BESIDE_BROWSER_WINDOW): void {
    this.setContent(position, text, [this.element('div', text, ROW_STYLE)]);
  }

  public showResults(results: readonly AccountConnection[]): void {
    const rows = results.map((result) => {
      const row = this.element('div', '', ROW_STYLE);
      const status = `font-weight:500;white-space:pre-line;color:${STATUS_COLOR[result.status]}`;
      row.append(this.element('div', result.email), this.element('div', ConnectionText.of(result), status));
      return row;
    });
    const spoken = results.map((result) => `${result.email}: ${ConnectionText.of(result)}`).join('. ');
    this.setContent(PANEL_POSITION.BESIDE_BROWSER_WINDOW, spoken, rows);
  }

  public hide(): void {
    this.host?.remove();
    this.host = null;
    this.content = null;
  }

  /**
   * A page can search also closed shadow roots with window.find(), and so guess an e-mail letter by letter. Inert content
   * is not searched, but it is hidden from screen readers too: they get the same text from the label, which is not searched.
   */
  private setContent(position: PanelPosition, spoken: string, rows: readonly HTMLElement[]): void {
    const content = this.open(position);
    content.replaceChildren(...rows);
    content.inert = true;
    content.parentElement?.setAttribute('aria-label', spoken);
  }

  /** The position counts only when the panel is not visible yet. */
  private open(wanted: PanelPosition): HTMLElement {
    if (this.content) return this.content;
    const { document, innerWidth } = this.window;
    const fitsBeside = innerWidth >= BROWSER_WINDOW_SPACE_PX + PANEL_WIDTH_PX;
    const besideBrowserWindow = fitsBeside
      ? `top:12px;right:${BROWSER_WINDOW_SPACE_PX}px`
      : `top:${BELOW_BROWSER_WINDOW_PX}px;right:12px`;
    const position = wanted === PANEL_POSITION.CORNER ? 'top:12px;right:12px' : besideBrowserWindow;

    this.host = this.element('div', '', HOST_STYLE);
    const panel = this.element('div', '', `${PANEL_STYLE};${position}`);
    panel.setAttribute('role', 'group');
    const header = this.element('div', '', HEADER_STYLE);
    const close = this.element('button', '✕', CLOSE_STYLE);
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => this.hide());
    header.append(this.element('span', `Google accounts for ${this.siteName}`), close);
    this.content = this.element('div');
    panel.append(header, this.content);
    this.host.attachShadow({ mode: 'closed' }).append(panel);
    document.documentElement.append(this.host);
    return this.content;
  }

  private element(tag: string, text = '', style = ''): HTMLElement {
    const element = this.window.document.createElement(tag);
    element.textContent = text;
    element.style.cssText = style;
    return element;
  }
}
