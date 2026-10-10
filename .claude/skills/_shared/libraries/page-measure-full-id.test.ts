import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as pageMeasure from "./page-measure.mjs";
import { serveStatic } from "./static-http.mjs";

const LIB_DIR = dirname(fileURLToPath(import.meta.url));

const CHROME =
  process.env.CHROME_PATH ??
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);

if (CHROME !== undefined) {
  process.env.CHROME_PATH = CHROME;

  test("full-id ops run without pages.json", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-full-id-"));
    const server = await serveStatic(root, null);
    const browser = await pageMeasure.launchIsolatedBrowser();
    try {
      writeFileSync(
        join(root, "index.html"),
        "<!doctype html><html><body><h1>Fixture</h1></body></html>",
      );
      const target = await pageMeasure.openBlankTab(browser);
      expect(/^[0-9A-F]{32}$/i.test(target)).toBe(true);

      rmSync(join(browser.runtimeDir, "pages.json"), { force: true });
      await pageMeasure.navigateTab(browser, target, server.origin + "/");

      rmSync(join(browser.runtimeDir, "pages.json"), { force: true });
      expect(
        await pageMeasure.evalOnPage(browser, target, "JSON.stringify(1+1)"),
      ).toBe(2);

      rmSync(join(browser.runtimeDir, "pages.json"), { force: true });
      await pageMeasure.closePage(browser, target);
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 120000);

  test("launch and close log the runtime dir to stderr", () => {
    const moduleUrl = join(LIB_DIR, "page-measure.mjs");
    const script =
      "import(" + JSON.stringify(moduleUrl) + ").then(async (m) => {" +
      " const browser = await m.launchIsolatedBrowser();" +
      " await m.openBlankTab(browser);" +
      " process.stdout.write(browser.runtimeDir + \"\\n\");" +
      " await m.closeBrowser(browser);" +
      "})";
    const run = spawnSync(process.execPath, ["-e", script], {
      encoding: "utf8",
      timeout: 120000,
    });
    expect(run.status).toBe(0);
    const runtimeDir = run.stdout.trim();
    expect(run.stderr).toContain("page-measure: runtime " + runtimeDir);
    expect(run.stderr).toContain(
      "page-measure: runtime removed " + runtimeDir,
    );
  }, 120000);
} else {
  test.skip("full-id ops run without pages.json", () => {});
  test.skip("launch and close log the runtime dir to stderr", () => {});
}

test("openBlankTab refuses a short target id naming blepsis 8f3ec8e", () => {
  const shimDir = mkdtempSync(join(tmpdir(), "blepsis-shim-"));
  const runtimeDir = mkdtempSync(join(tmpdir(), "blepsis-shim-rt-"));
  try {
    const stubPath = join(shimDir, "blepsis");
    writeFileSync(
      stubPath,
      "#!/bin/sh\ncase \"$1\" in open_tab) printf \"Opened new tab: ABCD1234  about:blank\\\\n\";; esac\nexit 0\n",
    );
    chmodSync(stubPath, 0o755);
    const moduleUrl = join(LIB_DIR, "page-measure.mjs");
    const script =
      "import(" + JSON.stringify(moduleUrl) + ").then(async (m) => {" +
      " await m.openBlankTab({ runtimeDir: " + JSON.stringify(runtimeDir) + ", binaryPath: null, port: 0, child: null });" +
      "}).catch((e) => {" +
      " process.stderr.write(String(e && e.message ? e.message : e) + \"\\n\");" +
      " process.exit(1);" +
      "})";
    const run = spawnSync(process.execPath, ["-e", script], {
      encoding: "utf8",
      timeout: 60000,
      env: { ...process.env, PATH: shimDir + ":" + process.env.PATH },
    });
    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain("8f3ec8e");
    expect(run.stderr).toContain("ABCD1234");
  } finally {
    rmSync(shimDir, { recursive: true, force: true });
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});
