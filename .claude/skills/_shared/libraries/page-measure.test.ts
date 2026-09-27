import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as pageMeasure from "./page-measure.mjs";

const LIB_DIR = dirname(fileURLToPath(import.meta.url));
const REVIEW_VARIANTS = resolve(
  LIB_DIR,
  "..",
  "..",
  "test-audit-design-impeccable",
  "kit",
  "scripts",
  "review-variants.mjs",
);

test("page-measure exports the launch plus measure surface", () => {
  expect(typeof pageMeasure.launchIsolatedBrowser).toBe("function");
  expect(typeof pageMeasure.capturePage).toBe("function");
  expect(typeof pageMeasure.measurePage).toBe("function");
  expect(typeof pageMeasure.probeTransform).toBe("function");
  expect(pageMeasure.VIEWPORTS).toEqual([360, 1440]);
});

test("review-variants imports page-measure and reaches its own arg validation", () => {
  const run = spawnSync(process.execPath, [REVIEW_VARIANTS], {
    encoding: "utf8",
  });
  expect(run.status).toBe(2);
  expect(run.stderr).toContain("Usage: review-variants.mjs");
});

test("launchIsolatedBrowser halts BROWSER_UNAVAILABLE with an empty PATH probe", () => {
  const moduleUrl = join(LIB_DIR, "page-measure.mjs");
  const run = spawnSync(
    process.execPath,
    [
      "-e",
      `import(${JSON.stringify(moduleUrl)}).then((m) => m.launchIsolatedBrowser())`,
    ],
    {
      encoding: "utf8",
      timeout: 60000,
      env: {
        ...process.env,
        PATH: "",
        CDP_BROWSER_BINARY: "",
        CHROME_PATH: "",
      },
    },
  );
  expect(run.status).not.toBe(0);
  expect(run.stderr).toContain("BROWSER_UNAVAILABLE");
});
