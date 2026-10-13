export const RUN_ENV: 'TAMDOMA_RUN_ID';
export const OWNER_ENV: 'TAMDOMA_BROWSER_OWNER';
export const RUN_TAG: 'TAMDOMA_BROWSER_RUN';
export const DIR_TAG: 'TAMDOMA_BROWSER_DIR';

export function ensureRunOwner(): string;
export function ensureBrowserOwner(): string;
export function browserEnvTags(runtimeDir?: string): Record<string, string>;
export function launchOptionsEnv(): Record<string, string>;
export function launchTestBrowser<TOptions extends { env?: Record<string, string> }, TBrowser>(
  chromium: { launch(options: TOptions & { env: Record<string, string> }): Promise<TBrowser> },
  options?: TOptions,
): Promise<TBrowser>;
