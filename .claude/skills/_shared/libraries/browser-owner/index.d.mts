export const RUN_ENV: 'TAMDOMA_RUN_ID';
export const OWNER_ENV: 'TAMDOMA_BROWSER_OWNER';
export const RUN_TAG: 'TAMDOMA_BROWSER_RUN';
export const DIR_TAG: 'TAMDOMA_BROWSER_DIR';

export function ensureRunOwner(): string;
export function ensureBrowserOwner(): string;
// When runtimeDir is given, it is also appended to the per-owner registry
// file under os.tmpdir()/tamdoma-browser-dirs/<owner>.dirs so the reaper can
// remove it after the browser's environ is wiped.
export function browserEnvTags(runtimeDir?: string): Record<string, string>;
export function launchOptionsEnv(): Record<string, string>;
export function launchTestBrowser<TOptions extends { env?: Record<string, string> }, TBrowser>(
  chromium: { launch(options: TOptions & { env: Record<string, string> }): Promise<TBrowser> },
  options?: TOptions,
): Promise<TBrowser>;
export function mintBrowserRuntime(prefix: string): { link: string; dir: string };
export function removeBrowserRuntime(runtime: { link: string; dir: string }): void;
export function stopBrowsersByProfile(profileDir: string): void;
export function stopBrowsersByProfiles(dirs: Iterable<string>): void;
export function procCmdlineArgs(pid: number): string[];
