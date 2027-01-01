/** Google client ids look like "606447380154-<random>.apps.googleusercontent.com", older ones have no random part. */
export class ClientId {
  /** The number of the app's Google project; Google's list of connected apps knows an app by the same number. */
  static projectNumber(clientId: unknown): string | null {
    if (typeof clientId !== 'string') return null;
    const number = clientId.split('.')[0]?.split('-')[0] ?? '';
    return number !== '' && Number.isSafeInteger(Number(number)) ? number : null;
  }
}
