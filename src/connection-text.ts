import { CONNECTION_STATUS } from './connections.models.ts';
import type { AccountConnection, ConnectionStatus } from './connections.models.ts';

export const STATUS_COLOR: Record<ConnectionStatus, string> = {
  [CONNECTION_STATUS.CONNECTED]: '#137333',
  [CONNECTION_STATUS.PROBABLE]: '#b06000',
  [CONNECTION_STATUS.NOT_FOUND]: '#5f6368',
  [CONNECTION_STATUS.UNKNOWN]: '#5f6368',
};

export const NOTICE = {
  CHECKING: 'Checking…',
  NOT_READABLE: 'Could not read your Google accounts',
} as const;

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const NO_BREAK_SPACE = '\u00A0';

export class ConnectionText {
  /** One line for the connection and, when it is known, one for the last pick. */
  static of({ status, matchedNames, connectedAt, lastPickedAt }: Omit<AccountConnection, 'email'>): string {
    const since = connectedAt === null ? '' : ` since ${ConnectionText.date(connectedAt)}`;
    const picked = lastPickedAt === null ? '' : `\nLast picked ${ConnectionText.date(lastPickedAt)}`;
    const names = `${matchedNames.join(', ')}${since}${picked}`;
    switch (status) {
      case CONNECTION_STATUS.CONNECTED:
        return `✔ Connected to ${names}`;
      case CONNECTION_STATUS.PROBABLE:
        return `? Probably connected: ${names}`;
      case CONNECTION_STATUS.NOT_FOUND:
        return 'No connection found';
      case CONNECTION_STATUS.UNKNOWN:
        return 'Unknown: could not read this account';
    }
  }

  private static date(time: number): string {
    return DATE_FORMAT.format(time).replaceAll(' ', NO_BREAK_SPACE);
  }
}
