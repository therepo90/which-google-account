export interface BuildInfo {
  readonly buildId: string;
}

/** An unpacked extension runs the code it was loaded with, but reads its files fresh from disk: that shows a newer build. */
export class BuildUpdater {
  public constructor(
    private readonly runningBuildId: string,
    private readonly readBuildOnDisk: () => Promise<BuildInfo>,
  ) {}

  public async isOutdated(): Promise<boolean> {
    try {
      return (await this.readBuildOnDisk()).buildId !== this.runningBuildId;
    } catch (error) {
      console.warn('[which-google-account] build on disk not readable', error); // e.g. in the middle of a build
      return false;
    }
  }
}
