import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as pageMeasure from "./page-measure.mjs";
import { serveStatic } from "./static-http.mjs";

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

test("launchIsolatedBrowser resolves Playwright-managed Chromium with extensions disabled", async () => {
  const managed = pageMeasure.managedChromiumPath();
  expect(managed === null || existsSync(managed)).toBe(true);
  const browser = await pageMeasure.launchIsolatedBrowser();
  try {
    expect(browser.binaryPath).toBe(managed);
    expect(browser.child.spawnargs).toContain("--disable-extensions");
    expect(browser.child.spawnargs[0]).toBe(browser.binaryPath);
  } finally {
    await pageMeasure.closeBrowser(browser);
  }
}, 120000);

// Criterion 2: lanes run on a machine with no desktop Chrome-family binary.
// A PATH holding only node + blepsis contains no browser name, so a launch
// that succeeds proves resolution never consulted PATH.
test("launchIsolatedBrowser launches with no browser binary on PATH", () => {
  const bin = mkdtempSync(join(tmpdir(), "page-measure-nobin-"));
  try {
    for (const tool of ["node", "blepsis"]) {
      const target = spawnSync("which", [tool], { encoding: "utf8" }).stdout.trim();
      expect(target, tool + " resolvable for restricted-PATH bin").not.toBe("");
      symlinkSync(target, join(bin, tool));
    }
    const moduleUrl = join(LIB_DIR, "page-measure.mjs");
    const script =
      "import(" + JSON.stringify(moduleUrl) + ").then(async (m) => {" +
      " const browser = await m.launchIsolatedBrowser();" +
      " process.stdout.write(browser.binaryPath);" +
      " await m.closeBrowser(browser);" +
      "})";
    const run = spawnSync(process.execPath, ["-e", script], {
      encoding: "utf8",
      timeout: 120000,
      env: { ...process.env, PATH: bin, CDP_BROWSER_BINARY: "", CHROME_PATH: "" },
    });
    // launchIsolatedBrowser logs runtime dir lines to stderr by design
    // (page-measure-full-id.test.ts asserts them); status+stdout carry it.
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toBe(pageMeasure.managedChromiumPath());
  } finally {
    rmSync(bin, { recursive: true, force: true });
  }
}, 120000);

// Criterion 2's named failure: with no managed Playwright browser resolvable
// the launch halts BROWSER_UNAVAILABLE and names the missing path. The env
// var redirects the Playwright browser root to a directory that does not
// exist, so no literal cache path appears in the test.
test("launchIsolatedBrowser halts BROWSER_UNAVAILABLE when the managed browser is missing", () => {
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
        PLAYWRIGHT_BROWSERS_PATH: join(tmpdir(), "ms-playwright-missing-e2e"),
        CDP_BROWSER_BINARY: "",
        CHROME_PATH: "",
      },
    },
  );
  expect(run.status).not.toBe(0);
  expect(run.stderr).toContain("BROWSER_UNAVAILABLE");
  expect(run.stderr).toContain("ms-playwright-missing-e2e");
});

const FIXTURE_HTML = [
  "<!doctype html><html><head><style>",
  "body { margin: 0; font-family: sans-serif; }",
  ".site-header { padding: 1rem 0; background: #fff; }",
  ".site-header > .container { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }",
  ".site-header nav ul { list-style: none; margin: 0; padding: 0; display: flex; gap: 1rem; flex-wrap: nowrap; white-space: nowrap; }",
  ".site-menu { position: relative; }",
  ".site-menu > summary { list-style: none; cursor: pointer; }",
  ".site-menu > summary::-webkit-details-marker { display: none; }",
  ".site-menu > nav ul { display: block; }",
  'header.site-header[data-behaviour="pinned"] { position: sticky; top: 0; z-index: 50; }',
  "h1, h2, h3, [id] { scroll-margin-top: 6rem; }",
  "@media (min-width: 70rem) {",
  "  .site-menu > summary { display: none; }",
  "  .site-menu::details-content { content-visibility: visible; }",
  "  .site-menu:not([open]) > nav { display: block; }",
  "  .site-header .site-menu nav ul { display: flex; }",
  "}",
  "@media (max-width: 70rem) {",
  "  .site-menu > nav { position: fixed; top: 0; left: 0; right: 0; max-height: 100dvh; overflow: auto; padding: 1rem; background: #fff; }",
  "}",
  ".tall { height: 1400px; }",
  "</style></head><body>",
  '<header class="site-header" data-behaviour="pinned"><div class="container">',
  '<a href="/">Brand</a>',
  '<details class="site-menu menu-sheet"><summary>Menu</summary>',
  '<nav aria-label="Site"><ul><li><a href="/a">A</a></li><li><a href="/b">B</a></li><li><a href="/c">C</a></li></ul></nav>',
  "</details>",
  "</div></header>",
  "<main>",
  '<div class="tall"></div>',
  '<h2 id="sec-1">Section 1</h2>',
  '<div class="tall"></div>',
  '<h2 id="sec-2">Section 2</h2>',
  '<div class="tall"></div>',
  "</main></body></html>",
].join("\n");

// Nav-chrome capture ops (site-nav plan D8) run unconditionally on the
// managed browser; a missing Playwright browser fails the launch naming it.
{
  test("nav-chrome ops measure a synthetic fixture page", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-fixture-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    try {
      writeFileSync(join(root, "index.html"), FIXTURE_HTML);
      const url = server.origin + "/";
      const png = (name: string): string => join(root, name);

      const menu = await pageMeasure.captureMenuOpen(
        browser,
        url,
        390,
        844,
        png("menu.png"),
      );
      expect(menu.open).toBe(true);
      expect(menu.controls).toBe(4);
      // The Tab-walk from the summary reached the last nav link.
      expect(menu.last_link_visible).toBe(true);
      expect(existsSync(png("menu.png"))).toBe(true);

      const scrolled = await pageMeasure.captureScrolled(
        browser,
        url,
        1440,
        800,
        png("scrolled.png"),
      );
      expect(scrolled.scroll_y).toBeGreaterThan(800);
      expect(scrolled.pinned_visible).toBe(true);
      // The scrolled verdict carries no anchor verdict (live-replay #19).
      expect("anchor_covered" in scrolled).toBe(false);
      expect(existsSync(png("scrolled.png"))).toBe(true);

      const anchor = await pageMeasure.captureAnchor(
        browser,
        url,
        "sec-2",
        1440,
        800,
        png("anchor.png"),
      );
      expect(anchor.target_visible).toBe(true);
      expect(anchor.covered_by_pinned).toBe(false);
      expect(existsSync(png("anchor.png"))).toBe(true);

      const fit1440 = await pageMeasure.measureHeaderFit(
        browser,
        url,
        1440,
        800,
        null,
      );
      expect(fit1440.rows).toBe(1);
      expect(fit1440.overflow_px).toBe(0);

      const fit1024 = await pageMeasure.measureHeaderFit(
        browser,
        url,
        1024,
        800,
        null,
      );
      // Menu mode at 1024: no desktop nav row rendered.
      expect(fit1024.rows).toBe(0);
      expect(fit1024.overflow_px).toBe(0);

      // Over-wide nav: twelve 22-char labels cannot fit the container row.
      // Links keep one row (nowrap) but the container-bound overflow is honest.
      const wideItems = Array.from(
        { length: 12 },
        (_, i) => `<li><a href="/w${i}">Twenty Two Character Lbl ${i}</a></li>`,
      ).join("");
      writeFileSync(
        join(root, "wide.html"),
        FIXTURE_HTML.replace(
          "<li><a href=\"/a\">A</a></li><li><a href=\"/b\">B</a></li><li><a href=\"/c\">C</a></li>",
          wideItems,
        ),
      );
      const fitWide = await pageMeasure.measureHeaderFit(
        browser,
        server.origin + "/wide.html",
        1440,
        800,
        null,
      );
      expect(fitWide.rows).toBe(1);
      expect(fitWide.overflow_px).toBeGreaterThan(0);
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 120000);

  test("a fragment arrival under the pinned header still reports covered", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-covered-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    try {
      // No scroll-margin: the sticky header lands over the fragment target.
      writeFileSync(
        join(root, "index.html"),
        FIXTURE_HTML.replace("h1, h2, h3, [id] { scroll-margin-top: 6rem; }", ""),
      );
      const url = server.origin + "/";

      const scrolled = await pageMeasure.captureScrolled(
        browser,
        url,
        1440,
        800,
        null,
      );
      // Even where an element sits under the pinned header, scrolled no
      // longer emits an anchor verdict.
      expect("anchor_covered" in scrolled).toBe(false);

      const anchor = await pageMeasure.captureAnchor(
        browser,
        url,
        "sec-2",
        1440,
        800,
        null,
      );
      expect(anchor.target_visible).toBe(true);
      expect(anchor.covered_by_pinned).toBe(true);
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 120000);
}


// ---------------------------------------------------------------------------
// F3 regression (check.fix round 2): a blepsis mutating op that applied its
// effect and then lost its reply must not be replayed by bcOk. The stub
// CLI records every invocation and answers with the retryable-class
// envelope blepsis emits when a Runtime.evaluate response times out
// post-dispatch (cdp_timeout, retryable:true). Prior code re-dispatched the
// op; the repaired code fails it once and leaves the retry to the
// measurement-boundary restart.
// ---------------------------------------------------------------------------

const BLEPSIS_LOST_REPLY_STUB = `#!/usr/bin/env bun
// Fake blepsis CLI: counts invocations per op under BLEPSIS_RUNTIME_DIR and
// always answers the mutating op with a post-dispatch lost-reply envelope.
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.env.BLEPSIS_RUNTIME_DIR;
const op = process.argv[2];
appendFileSync(join(dir, 'invocations.log'), op + '\\n');
// Mutating op: effect applied, reply lost. Emit the real envelope class.
console.error(JSON.stringify({ name: 'BrowserCoreError', code: 'cdp_timeout', retryable: true, message: 'Timeout: Runtime.evaluate', context: { method: 'Runtime.evaluate', timeoutMs: 15000 } }));
console.error('Error: Timeout: Runtime.evaluate');
process.exit(1);
`;

// browser-socket-runtime criterion 5: the browser-owner registry and the
// TAMDOMA_BROWSER_DIR tag hold the real runtime dir, never the pm- link;
// --user-data-dir is the real profile; a bcOk op through the link drives the
// already-launched browser (blepsis re-checks the pin against CDP_PROFILE_DIR,
// so the wrong profile would launch a second browser or fail
// incompatible_override). The registry .dirs file is the durable record of
// the tag, which chromium wipes from environ ~300 ms after spawn.
test("launch registers the real dir, pins the real profile and answers ops through the link", async () => {
  // The fake XDG anchors at /tmp like the real /run/user/<uid>: nesting it
  // under a deep run TMPDIR would push the pm- link past the socket budget
  // the link exists to satisfy.
  const xdgRoot = mkdtempSync("/tmp/pm-xdg-");
  const priorXdg = process.env.XDG_RUNTIME_DIR;
  process.env.XDG_RUNTIME_DIR = xdgRoot;
  let browser: Awaited<ReturnType<typeof pageMeasure.launchIsolatedBrowser>> | null = null;
  try {
    browser = await pageMeasure.launchIsolatedBrowser();
    const link = browser.runtimeDir;
    const real = browser.realDir;
    expect(basename(link)).toMatch(/^pm-/);
    expect(lstatSync(link).isSymbolicLink()).toBe(true);
    expect(realpathSync(link)).toBe(realpathSync(real));
    expect(lstatSync(real).isSymbolicLink()).toBe(false);

    // The spawned browser carries --user-data-dir=<real profile>.
    const udd = (browser.child.spawnargs as string[]).find((a) => a.startsWith("--user-data-dir="));
    expect(udd).toBe("--user-data-dir=" + join(real, "browser-profile"));

    // The registry file for this owner records the real dir, never the link.
    const owner = process.env.TAMDOMA_BROWSER_OWNER as string;
    const registry = readFileSync(join(tmpdir(), "tamdoma-browser-dirs", owner + ".dirs"), "utf8").split("\n").filter(Boolean);
    expect(registry).toContain(real);
    expect(registry).not.toContain(link);

    // An op through the link reaches that same pinned browser: bcOk throws
    // on incompatible_override, and no second browser runs a profile under
    // the link (a missing CDP_PROFILE_DIR would make blepsis launch one).
    await pageMeasure.bcOk(link, ["list_tabs"]);
    const procs = spawnSync("ps", ["-eo", "args"], { encoding: "utf8" }).stdout
      .split("\n").filter((line) => line.includes("--user-data-dir="));
    expect(procs.filter((line) => line.includes(basename(xdgRoot)))).toEqual([]);
    expect(procs.some((line) => line.includes("--user-data-dir=" + join(real, "browser-profile")))).toBe(true);
    expect(existsSync(real)).toBe(true);
  } finally {
    if (browser !== null) await pageMeasure.closeBrowser(browser);
    if (priorXdg === undefined) delete process.env.XDG_RUNTIME_DIR;
    else process.env.XDG_RUNTIME_DIR = priorXdg;
    rmSync(xdgRoot, { recursive: true, force: true });
  }
}, 120000);

// bc's dead-link contract: when the link's target is gone, the op resolves a
// non-zero status naming the missing target without spawning blepsis, so a
// closed runtime can never silently recreate a dir outside the run root.
test("bcOk resolves non-zero without spawning on a dead runtime link", async () => {
  const root = mkdtempSync(join(tmpdir(), "pm-dead-"));
  const xdgRoot = mkdtempSync(join(tmpdir(), "pm-xdg-dead-"));
  const dir = join(root, "real-runtime");
  const link = join(xdgRoot, "pm-dead0");
  mkdirSync(dir);
  symlinkSync(dir, link);
  rmSync(dir, { recursive: true, force: true });
  // No browser binary resolvable, so if bc spawned blepsis anyway it could
  // only fail — it must not recreate the missing target or launch anything.
  const priorBinary = process.env.CDP_BROWSER_BINARY;
  process.env.CDP_BROWSER_BINARY = join(root, "no-such-browser");
  try {
    const err = await pageMeasure.bcOk(link, ["list_tabs"]).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err, "dead link resolved to success").not.toBeNull();
    expect(String(err)).toContain("real-runtime");
    expect(existsSync(dir)).toBe(false);
  } finally {
    if (priorBinary === undefined) delete process.env.CDP_BROWSER_BINARY;
    else process.env.CDP_BROWSER_BINARY = priorBinary;
    rmSync(root, { recursive: true, force: true });
    rmSync(xdgRoot, { recursive: true, force: true });
  }
}, 30000);

test("bcOk does not replay a mutating op whose reply was lost post-dispatch", async () => {
  const root = mkdtempSync(join(tmpdir(), "page-measure-lost-reply-"));
  try {
    const binDir = join(root, "bin");
    mkdirSync(binDir);
    writeFileSync(join(binDir, "blepsis"), BLEPSIS_LOST_REPLY_STUB, { mode: 0o755 });
    const runtimeDir = join(root, "runtime");
    mkdirSync(runtimeDir);
    const priorPath = process.env.PATH;
    process.env.PATH = binDir + ":" + priorPath;
    try {
      await expect(
        pageMeasure.bcOk(runtimeDir, ["eval", "TARGETID", "window.x = 1"]),
      ).rejects.toThrow(/blepsis eval failed/);
    } finally {
      process.env.PATH = priorPath;
    }
    const invocations = readFileSync(join(runtimeDir, "invocations.log"), "utf8")
      .split("\n")
      .filter((line) => line === "eval");
    expect(invocations.length).toBe(1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 30000);
