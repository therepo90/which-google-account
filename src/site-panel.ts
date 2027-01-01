import { ConnectionText, STATUS_COLOR } from './connection-text.ts';
import type { AccountConnection } from './connections.models.ts';

// Chrome draws its sign-in window over the top right corner of the page, about 380 px wide.
const BROWSER_WINDOW_SPACE_PX = 410;
const PANEL_WIDTH_PX = 300;
const BELOW_BROWSER_WINDOW_PX = 320;

const HOST_STYLE = 'all:initial;position:fixed;z-index:2147483647';
const PANEL_STYLE =
  `box-sizing:border-box;width:${PANEL_WIDTH_PX}px;padding:12px 16px;border-radius:12px;background:#fff;color:#1f1f1f;` +
  'box-shadow:0 2px 12px rgba(0,0,0,.35);font:13px/18px system-ui,sans-serif;text-align:left';
const HEADER_STYLE = 'display:flex;justify-content:space-between;font-weight:600';
const CLOSE_STYLE = 'all:unset;cursor:pointer;padding:0 4px';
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
    this.open(position).replaceChildren(this.element('div', text, ROW_STYLE));
  }

  public showResults(results: readonly AccountConnection[]): void {
    const rows = results.map((result) => {
      const row = this.element('div', '', ROW_STYLE);
      const status = `font-weight:500;white-space:pre-line;color:${STATUS_COLOR[result.status]}`;
      row.append(this.element('div', result.email), this.element('div', ConnectionText.of(result), status));
      return row;
    });
    this.open(PANEL_POSITION.BESIDE_BROWSER_WINDOW).replaceChildren(...rows);
  }

  public hide(): void {
    this.host?.remove();
    this.host = null;
    this.content = null;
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

    this.host = this.element('div', '', `${HOST_STYLE};${position}`);
    const panel = this.element('div', '', PANEL_STYLE);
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
