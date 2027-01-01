import type { CheerioAPI } from 'cheerio/slim';

const DATA_SCRIPT_START = 'AF_initDataCallback(';
const DATA_START = 'data:';
const DATA_END = ', sideChannel:';

/** Google's pages carry their data in scripts: AF_initDataCallback({key: 'ds:1', hash: '2', data:<JSON>, sideChannel: {}}); */
export class PageData {
  static blocks($: CheerioAPI): unknown[] {
    return $('script')
      .toArray()
      .map((script) => PageData.parse($(script).text()))
      .filter((block) => block !== undefined);
  }

  private static parse(script: string): unknown {
    const start = script.indexOf(DATA_START);
    const end = script.lastIndexOf(DATA_END);
    if (!script.trimStart().startsWith(DATA_SCRIPT_START) || start < 0 || end < start) return undefined;
    try {
      return JSON.parse(script.slice(start + DATA_START.length, end));
    } catch {
      return undefined; // some blocks hold code instead of JSON
    }
  }
}
