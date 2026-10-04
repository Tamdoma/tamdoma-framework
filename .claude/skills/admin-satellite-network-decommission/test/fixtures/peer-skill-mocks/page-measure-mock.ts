// Fixture peer contract: .claude/skills/_shared/libraries/page-measure.mjs canonical live-verify surface 1.0.0

import { appendFile } from "node:fs/promises";

const record = async (call: string, args: readonly unknown[]): Promise<void> => {
  const logPath = process.env.TAMDOMA_TEARDOWN_PAGE_MEASURE_LOG;
  if (logPath !== undefined) {
    await appendFile(logPath, `${JSON.stringify({ call, args })}\n`);
  }
};

export const launchIsolatedBrowser = async (): Promise<{ readonly fake: true }> => {
  await record("launchIsolatedBrowser", []);
  return { fake: true };
};

export const openPage = async (browser: unknown, url: string): Promise<string> => {
  await record("openPage", [url]);
  return "mock-target-1";
};

export const evalOnPage = async (browser: unknown, target: string, expression: string): Promise<boolean> => {
  await record("evalOnPage", [target, expression]);
  return process.env.TAMDOMA_TEARDOWN_BROWSER_EXPECT_PRESENT === "1";
};

export const closePage = async (browser: unknown, target: string): Promise<void> => {
  await record("closePage", [target]);
};

export const closeBrowser = async (browser: unknown): Promise<void> => {
  await record("closeBrowser", []);
};
