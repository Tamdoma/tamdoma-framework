import { afterAll, describe, expect, test } from "bun:test";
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
  ".site-menu > summary { list-style: none; cursor: pointer; position: relative; z-index: 2; display: inline-flex; align-items: center; min-height: 2.75rem; }",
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
  "  .site-menu > nav { position: fixed; z-index: 1; top: 0; left: 0; right: 0; max-height: 100dvh; overflow: auto; padding: 1rem; background: #fff; }",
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
      // phone-chrome-fit: tapping the toggle closes the open menu with
      // focus on the toggle, and the same tap opens and closes with JS off.
      expect(menu.closes).toEqual({
        tap: { closed: true, focus_on_toggle: true },
      });
      expect(menu.js_off).toEqual({ opens: true, closes: true });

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

      // phone-chrome-fit: the phone header measure reports clipped brand
      // text, page overflow and toggle visibility on the visible chrome.
      const phone360 = await pageMeasure.measurePhoneHeader(
        browser,
        url,
        360,
        800,
        null,
      );
      expect(phone360.brand_clipped).toBe(false);
      expect(typeof phone360.brand_text).toBe("string");
      expect(phone360.brand_text.length).toBeGreaterThan(0);
      expect(phone360.clip_ancestors).toEqual([]);
      expect(phone360.overflow_x_px).toBe(0);
      expect(phone360.toggle_visible).toBe(true);
      const phone390 = await pageMeasure.measurePhoneHeader(
        browser,
        url,
        390,
        800,
        null,
      );
      expect(phone390.brand_clipped).toBe(false);
      expect(phone390.toggle_visible).toBe(true);
      // The same fixture brand clipped by an ancestor must surface as
      // brand_clipped with the ancestor named.
      writeFileSync(
        join(root, "clipped.html"),
        FIXTURE_HTML.replace(
          '<a href="/">Brand</a>',
          '<a href="/" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; width: 60px;">A much longer brand name</a>',
        ),
      );
      const clipped = await pageMeasure.measurePhoneHeader(
        browser,
        server.origin + "/clipped.html",
        360,
        800,
        null,
      );
      expect(clipped.brand_clipped).toBe(true);
      expect(clipped.clip_ancestors.length).toBeGreaterThan(0);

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

  // homepage-chain-recording G9 reproduction: on a designed homepage the
  // chrome sits on <body>, which keeps the profile font; the design owns
  // <main>. design_profile must read the design surface's heading and
  // dominant body text font, not document.body.
  test("design_profile measures the main content surface, not document.body", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-profile-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    try {
      writeFileSync(
        join(root, "index.html"),
        [
          "<!doctype html><html><head><style>",
          ":root { --profile-spacing: 1rem; --profile-radius: 0.5rem; }",
          "body { font-family: 'ProfileBody', system-ui, sans-serif; }",
          "h1, h2, h3 { font-family: 'ProfileHead', serif; }",
          "main { font-family: 'DesignBody', fantasy; }",
          "main h1 { font-family: 'DesignHead', fantasy; }",
          "</style></head><body>",
          "<header><h2>Site nav heading</h2><a href=\"/\">Brand</a></header>",
          "<main><h1>Design hero</h1><p>Body copy in the design font.</p>",
          "<p>More copy so the design font dominates.</p></main>",
          "</body></html>",
        ].join("\n"),
      );
      const measured = await pageMeasure.measurePage(
        browser,
        server.origin + "/",
        1440,
      );
      const profile = measured.design_profile as {
        heading_family: string;
        body_family: string;
      } | null;
      expect(profile).not.toBeNull();
      const primary = (value: string): string =>
        value.replace(/["']/g, "").split(",")[0]!.trim().toLowerCase();
      expect(primary(profile!.heading_family)).toBe("designhead");
      expect(primary(profile!.body_family)).toBe("designbody");

      // Same page with no design rules: the probe still reads the profile
      // fonts the page's chrome and content both carry.
      writeFileSync(
        join(root, "plain.html"),
        [
          "<!doctype html><html><head><style>",
          ":root { --profile-spacing: 1rem; --profile-radius: 0.5rem; }",
          "body { font-family: 'ProfileBody', system-ui, sans-serif; }",
          "h1, h2, h3 { font-family: 'ProfileHead', serif; }",
          "</style></head><body>",
          "<header><a href=\"/\">Brand</a></header>",
          "<main><h1>Plain heading</h1><p>Profile body copy.</p></main>",
          "</body></html>",
        ].join("\n"),
      );
      const plain = await pageMeasure.measurePage(
        browser,
        server.origin + "/plain.html",
        1440,
      );
      const plainProfile = plain.design_profile as {
        heading_family: string;
        body_family: string;
      } | null;
      expect(plainProfile).not.toBeNull();
      expect(primary(plainProfile!.heading_family)).toBe("profilehead");
      expect(primary(plainProfile!.body_family)).toBe("profilebody");

      // Undesigned 404 shape: the hero h1 sits before <main> and main
      // carries no heading; heading_family is the hero's font.
      writeFileSync(
        join(root, "notfound.html"),
        [
          "<!doctype html><html><head><style>",
          ":root { --profile-spacing: 1rem; --profile-radius: 0.5rem; }",
          "body { font-family: 'ProfileBody', system-ui, sans-serif; }",
          "h1, h2, h3 { font-family: 'ProfileHead', serif; }",
          "</style></head><body>",
          "<header><a href=\"/\">Brand</a></header>",
          "<h1>Nothing here</h1>",
          "<main><p>That page does not exist.</p><a href=\"/\">Home</a></main>",
          "</body></html>",
        ].join("\n"),
      );
      const notFound = await pageMeasure.measurePage(
        browser,
        server.origin + "/notfound.html",
        1440,
      );
      const notFoundProfile = notFound.design_profile as {
        heading_family: string;
        body_family: string;
      } | null;
      expect(notFoundProfile).not.toBeNull();
      expect(primary(notFoundProfile!.heading_family)).toBe("profilehead");
      expect(primary(notFoundProfile!.body_family)).toBe("profilebody");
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
// Fake blepsis CLI: counts dispatches under BLEPSIS_RUNTIME_DIR and always
// answers the mutating op with a post-dispatch lost-reply envelope. Two
// transports: a non-serve argv call keeps today's one-shot shape (log the op
// name, envelope on stderr, exit 1); serve reads {id, args} lines, logs
// args, and replies with the same envelope keyed to the request id.
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.env.BLEPSIS_RUNTIME_DIR;
const ENVELOPE = JSON.stringify({ name: 'BrowserCoreError', code: 'cdp_timeout', retryable: true, message: 'Timeout: Runtime.evaluate', context: { method: 'Runtime.evaluate', timeoutMs: 15000 } });
const ERR_TEXT = 'Error: Timeout: Runtime.evaluate';
if (process.argv[2] === 'serve') {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\\n')) !== -1) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      let req;
      try { req = JSON.parse(line); } catch { continue; }
      appendFileSync(join(dir, 'invocations.log'), req.args.join(' ') + '\\n');
      process.stdout.write(JSON.stringify({ id: req.id, status: 1, stdout: '', stderr: ERR_TEXT + '\\n' + ENVELOPE + '\\n' }) + '\\n');
    }
  });
  process.stdin.on('end', () => process.exit(0));
} else {
  const op = process.argv[2];
  appendFileSync(join(dir, 'invocations.log'), op + '\\n');
  console.error(ENVELOPE);
  console.error(ERR_TEXT);
  process.exit(1);
}
`;

// Session-boundary fake blepsis: speaks both transports under one binary.
// BLEPSIS_STUB_PLAN is a JSON object keyed by args.join(' ') with an args[0]
// then '*' fallback. Each entry: { status?, stdout?, stderr?, delay?, drop?,
// die? }. In serve mode one {id,args} line in gets one {id,status,stdout,
// stderr} line out; 'drop' never answers, 'die' exits the child without
// answering, 'delay' postpones the reply so a late answer outlives the
// request deadline. Every request dispatch is logged 'pid=<pid> <args...>' to
// requests.log inside the runtime dir; non-serve argv goes to spawn.log.
const BLEPSIS_SERVE_STUB = `#!/usr/bin/env bun
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = process.env.BLEPSIS_RUNTIME_DIR;
const plan = JSON.parse(process.env.BLEPSIS_STUB_PLAN || '{}');
const pick = (args) => plan[args.join(' ')] ?? plan[args[0]] ?? plan['*'] ?? {};
const log = (file, args) => appendFileSync(join(dir, file), 'pid=' + process.pid + ' ' + args.join(' ') + '\\n');
if (process.argv[2] === 'serve') {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\\n')) !== -1) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      let req;
      try { req = JSON.parse(line); } catch { continue; }
      const args = req.args;
      log('requests.log', args);
      const spec = pick(args);
      if (spec.die) process.exit(1);
      if (spec.drop) continue;
      const write = () => process.stdout.write(JSON.stringify({ id: req.id, status: spec.status ?? 0, stdout: spec.stdout ?? '', stderr: spec.stderr ?? '' }) + '\\n');
      if (spec.delay) setTimeout(write, spec.delay); else write();
    }
  });
  process.stdin.on('end', () => process.exit(0));
} else {
  const args = process.argv.slice(2);
  log('spawn.log', args);
  const spec = pick(args);
  if (spec.die) process.exit(1);
  process.stdout.write(spec.stdout ?? '');
  process.stderr.write(spec.stderr ?? '');
  process.exit(spec.status ?? 0);
}
`;

// Install the serve stub on PATH with its plan and run fn with the env
// scoped, restoring both afterwards.
const withStubEnv = async <T>(
  root: string,
  plan: Record<string, unknown>,
  fn: () => Promise<T>,
): Promise<T> => {
  const bin = join(root, "bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, "blepsis"), BLEPSIS_SERVE_STUB, { mode: 0o755 });
  const priorPath = process.env.PATH;
  const priorPlan = process.env.BLEPSIS_STUB_PLAN;
  process.env.PATH = bin + ":" + priorPath;
  process.env.BLEPSIS_STUB_PLAN = JSON.stringify(plan);
  try {
    return await fn();
  } finally {
    process.env.PATH = priorPath;
    if (priorPlan === undefined) delete process.env.BLEPSIS_STUB_PLAN;
    else process.env.BLEPSIS_STUB_PLAN = priorPlan;
  }
};

const requestLog = (runtimeDir: string): string[] =>
  readFileSync(join(runtimeDir, "requests.log"), "utf8").trim().split("\n");

const pidsIn = (lines: string[]): Set<string> =>
  new Set(lines.map((l) => l.split(" ")[0]));

test("session requests on one runtime run concurrently and answer by id", async () => {
  const root = mkdtempSync(join(tmpdir(), "pm-session-concurrent-"));
  try {
    const runtimeDir = join(root, "runtime");
    mkdirSync(runtimeDir);
    const { navOut, evalOut, order } = await withStubEnv(root, {
      "navigate T1 http://x/": { delay: 400, stdout: "NAV-OK" },
      "eval T2 expr": { delay: 20, stdout: "EVAL-OK" },
      "eval T3 boom": { status: 1, stderr: "BROKEN-T3" },
    }, async () => {
      const order: string[] = [];
      const [navOut, evalOut] = await Promise.all([
        pageMeasure
          .bcOk(runtimeDir, ["navigate", "T1", "http://x/"])
          .then((v) => { order.push("navigate"); return v; }),
        pageMeasure
          .bcOk(runtimeDir, ["eval", "T2", "expr"])
          .then((v) => { order.push("eval"); return v; }),
      ]);
      // Per-request stderr reaches its own caller through bcOk's usual shape.
      await expect(pageMeasure.bcOk(runtimeDir, ["eval", "T3", "boom"]))
        .rejects.toThrow("blepsis eval failed: BROKEN-T3");
      return { navOut, evalOut, order };
    });
    expect(evalOut).toBe("EVAL-OK");
    expect(navOut).toBe("NAV-OK");
    // Completion order, not dispatch order: the quick request answers first.
    expect(order).toEqual(["eval", "navigate"]);
    const requests = requestLog(runtimeDir);
    expect(requests.filter((l) => l.includes("navigate T1")).length).toBe(1);
    expect(requests.filter((l) => l.includes("eval T2")).length).toBe(1);
    expect(pidsIn(requests).size).toBe(1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 60000);

test("a request that times out fails ambiguous, is never replayed, and its late reply is discarded", async () => {
  const root = mkdtempSync(join(tmpdir(), "pm-session-timeout-"));
  try {
    const runtimeDir = join(root, "runtime");
    mkdirSync(runtimeDir);
    const t0 = Date.now();
    await withStubEnv(root, {
      "eval slow": { delay: 31000, stdout: "LATE" },
      "eval ping": { delay: 30, stdout: "PONG" },
      "eval across": { delay: 4000, stdout: "ACROSS-OK" },
    }, async () => {
      const slow = pageMeasure.bcOk(runtimeDir, ["eval", "slow"]).then(
        () => "resolved",
        (e: unknown) => String(e instanceof Error ? e.message : e),
      );
      // Productive traffic keeps the session alive while the slow request
      // ages out: answers reset the silence window.
      const pings: Promise<string>[] = [];
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, 7000));
        pings.push(pageMeasure.bcOk(runtimeDir, ["eval", "ping"]));
      }
      const slowResult = await slow;
      expect(slowResult).not.toBe("resolved");
      expect(slowResult).toContain("blepsis eval failed");
      expect(Date.now() - t0).toBeGreaterThanOrEqual(25000);
      // The slow reply lands at ~31 s, after its request already settled
      // (~30 s). `across` is dispatched at ~30.3 s and stays pending until
      // ~34.3 s, so it is in flight across that arrival: the late reply must
      // be discarded by its settled id — a misdelivered reply would resolve
      // `across` with LATE, and one that counted as an answer would mask
      // silence. The sibling's own reply still arrives and the session stays
      // productive.
      await new Promise((r) => setTimeout(r, 300));
      const across = await pageMeasure.bcOk(runtimeDir, ["eval", "across"]);
      expect(across).toBe("ACROSS-OK");
      const pong = await Promise.all(pings);
      expect(pong.every((p) => p === "PONG")).toBe(true);
    });
    const requests = requestLog(runtimeDir);
    expect(requests.filter((l) => l.includes("eval slow")).length).toBe(1);
    expect(pidsIn(requests).size).toBe(1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 90000);

test("a silent or dead serve fails its pending once and the next op starts fresh", async () => {
  const root = mkdtempSync(join(tmpdir(), "pm-session-dead-"));
  try {
    // Silent session: every request dropped except the revival op.
    const silentDir = join(root, "rt-silent");
    mkdirSync(silentDir);
    await withStubEnv(root, { "*": { drop: true }, "eval revived": { stdout: "REVIVED" } }, async () => {
      await expect(pageMeasure.bcOk(silentDir, ["open_tab", "about:blank"]))
        .rejects.toThrow(/blepsis open_tab failed/);
      // open_tab is in today's retry set, but an unanswered (ambiguous)
      // failure must never replay — and a fresh serve answers the next op.
      const revived = await pageMeasure.bcOk(silentDir, ["eval", "revived"]);
      expect(revived).toBe("REVIVED");
    });
    const silentReqs = requestLog(silentDir);
    expect(silentReqs.filter((l) => l.includes("open_tab")).length).toBe(1);
    expect(pidsIn(silentReqs).size).toBe(2);

    // Dead session: the stub exits on receipt of the request.
    const deadDir = join(root, "rt-dead");
    mkdirSync(deadDir);
    await withStubEnv(root, { "open_tab about:blank": { die: true }, "eval ok": { stdout: "OK" } }, async () => {
      await expect(pageMeasure.bcOk(deadDir, ["open_tab", "about:blank"]))
        .rejects.toThrow(/blepsis open_tab failed/);
      const ok = await pageMeasure.bcOk(deadDir, ["eval", "ok"]);
      expect(ok).toBe("OK");
    });
    const deadReqs = requestLog(deadDir);
    expect(deadReqs.filter((l) => l.includes("open_tab")).length).toBe(1);
    expect(pidsIn(deadReqs).size).toBe(2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 120000);

test("open_tab retries only a returned retryable envelope over a session", async () => {
  const root = mkdtempSync(join(tmpdir(), "pm-session-retry-"));
  try {
    const runtimeDir = join(root, "runtime");
    mkdirSync(runtimeDir);
    const envelope = JSON.stringify({ name: "BrowserCoreError", code: "cdp_timeout", retryable: true, message: "Timeout: Runtime.evaluate", context: { method: "Runtime.evaluate", timeoutMs: 15000 } });
    const t0 = Date.now();
    await withStubEnv(root, {
      "navigate T9 http://x/": { status: 1, stdout: "", stderr: "" },
      "open_tab about:blank": { status: 1, stderr: "Error: Timeout: Runtime.evaluate\n" + envelope + "\n" },
    }, async () => {
      // A returned empty failure over a session is not retryable: the request
      // was answered, so the op ran and failed. The empty-output heuristic
      // (engine died silently, op never ran) only applies to one-shot spawns.
      // navigate sits in today's retry set, so a mistaken fallback to that
      // heuristic would replay it.
      await expect(pageMeasure.bcOk(runtimeDir, ["navigate", "T9", "http://x/"]))
        .rejects.toThrow(/blepsis navigate failed/);
      // A returned retryable envelope still gets today's two retries and
      // two-second waits on a session op.
      await expect(pageMeasure.bcOk(runtimeDir, ["open_tab", "about:blank"]))
        .rejects.toThrow(/blepsis open_tab failed/);
    });
    const requests = requestLog(runtimeDir);
    expect(requests.filter((l) => l.includes("navigate")).length).toBe(1);
    expect(requests.filter((l) => l.includes("open_tab")).length).toBe(3);
    expect(Date.now() - t0).toBeGreaterThanOrEqual(3000);
    expect(pidsIn(requests).size).toBe(1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 60000);

test("a blepsis without serve fails the first op naming the install message", async () => {
  const root = mkdtempSync(join(tmpdir(), "pm-no-serve-"));
  try {
    const bin = join(root, "bin");
    mkdirSync(bin);
    writeFileSync(join(bin, "blepsis"),
      "#!/bin/sh\n" +
      "echo \"$*\" >> \"" + join(root, "spawn.log") + "\"\n" +
      "echo 'unknown command: ' \"$1\" >&2\n" +
      "exit 2\n",
      { mode: 0o755 });
    const runtimeDir = join(root, "runtime");
    mkdirSync(runtimeDir);
    const priorPath = process.env.PATH;
    process.env.PATH = bin + ":" + priorPath;
    try {
      await expect(pageMeasure.bcOk(runtimeDir, ["open_tab", "about:blank"]))
        .rejects.toThrow(/Install blepsis:/);
    } finally {
      process.env.PATH = priorPath;
    }
    // Never a per-op fallback: the session's `serve` attempt is the only spawn.
    const spawns = readFileSync(join(root, "spawn.log"), "utf8").trim().split("\n");
    expect(spawns).toEqual(["serve"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 30000);

test("an owning process exits naturally with an open session", async () => {
  const root = mkdtempSync(join(tmpdir(), "pm-owner-exit-"));
  try {
    const runtimeDir = join(root, "runtime");
    mkdirSync(runtimeDir);
    const bin = join(root, "bin");
    mkdirSync(bin);
    writeFileSync(join(bin, "blepsis"), BLEPSIS_SERVE_STUB, { mode: 0o755 });
    const moduleUrl = join(LIB_DIR, "page-measure.mjs");
    const script =
      "import(" + JSON.stringify(moduleUrl) + ").then(async (m) => {" +
      " await m.bcOk(" + JSON.stringify(runtimeDir) + ", ['eval', 'T1', 'expr']);" +
      " process.stdout.write('child-done');" +
      "})";
    const run = spawnSync(process.execPath, ["-e", script], {
      encoding: "utf8",
      timeout: 60000,
      env: { ...process.env, BLEPSIS_STUB_PLAN: JSON.stringify({ "eval T1 expr": { stdout: "OK" } }), PATH: bin + ":" + String(process.env.PATH) },
    });
    // The child must exit on its own: an open session never keeps its owner
    // alive (unref'd child, pipes and watchdog).
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain("child-done");
    const requests = requestLog(runtimeDir);
    const servePid = Number(requests[0].split(" ")[0].slice(4));
    expect(servePid).toBeGreaterThan(0);
    // Owner death closed the pipes; serve exits 0 on stdin end.
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline && existsSync("/proc/" + servePid)) {
      await new Promise((r) => setTimeout(r, 100));
    }
    expect(existsSync("/proc/" + servePid)).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 90000);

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

    // An op through the link reaches that same pinned browser: accepted ops
    // run over the session, and blepsis re-checks the pin against
    // CDP_PROFILE_DIR, so the wrong profile would launch a second browser or
    // fail incompatible_override. open_tab plus a single-target stop exercise
    // the session (list_tabs is refused by serve and stays one-shot).
    const opened = await pageMeasure.bcOk(link, ["open_tab", "about:blank"]);
    const targetId = opened.match(/Opened new tab: (\S+)/)![1];
    await pageMeasure.bcOk(link, ["stop", targetId]);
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
      .filter((line) => line.split(" ")[0] === "eval");
    expect(invocations.length).toBe(1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 30000);

// ---------------------------------------------------------------------------
// focus-walk-identity: the Tab-walk must compare element identity, not the
// {tag, id, text} label. All five done-criteria measure real served pages in
// the managed headless Chromium through one shared launchIsolatedBrowser, the
// boundary measurePage exercises in production.
// ---------------------------------------------------------------------------

type FocusEntry = { tag: string; id: string | null; text: string };

const focusEntries = (measured: { focus_order: unknown[] }): FocusEntry[] =>
  measured.focus_order as FocusEntry[];

describe("focus-order walk on served pages", () => {
  let browser: Awaited<ReturnType<typeof pageMeasure.launchIsolatedBrowser>> | null = null;
  const servers: Awaited<ReturnType<typeof serveStatic>>[] = [];
  const roots: string[] = [];

  const sharedBrowser = async (): Promise<
    Awaited<ReturnType<typeof pageMeasure.launchIsolatedBrowser>>
  > => {
    if (browser === null) browser = await pageMeasure.launchIsolatedBrowser();
    return browser;
  };

  const serveFiles = async (
    files: Record<string, string>,
  ): Promise<Awaited<ReturnType<typeof serveStatic>>> => {
    const root = mkdtempSync(join(tmpdir(), "focus-walk-"));
    roots.push(root);
    for (const [name, html] of Object.entries(files)) {
      writeFileSync(join(root, name), html);
    }
    const server = await serveStatic(root, null);
    servers.push(server);
    return server;
  };

  const page = (body: string): string =>
    "<!doctype html><html><body>" + body + "</body></html>";

  const readMorePage = page(
    '<a href="/home">Home</a>' +
      '<a href="/a">Read more</a>' +
      '<a href="/b">Read more</a>' +
      '<button>Apply</button>' +
      '<input type="text" name="q">' +
      '<a href="/c">Read more</a>',
  );

  afterAll(async () => {
    for (const server of servers) await server.close();
    if (browser !== null) await pageMeasure.closeBrowser(browser);
    for (const root of roots) rmSync(root, { recursive: true, force: true });
  });

  // Criterion 1 (reproduces #355): two controls sharing tag, id and text are
  // different elements; the walk records all six controls once each, then the
  // body entry, and stops only when focus returns to the first link.
  test("focus walk records same-label controls once each in Tab order", async () => {
    const b = await sharedBrowser();
    const server = await serveFiles({ "index.html": readMorePage });
    const measured = await pageMeasure.measurePage(b, server.origin + "/", 1440);
    const entries = focusEntries(measured);
    expect(entries.slice(0, 6)).toEqual([
      { tag: "a", id: null, text: "Home" },
      { tag: "a", id: null, text: "Read more" },
      { tag: "a", id: null, text: "Read more" },
      { tag: "button", id: null, text: "Apply" },
      { tag: "input", id: null, text: "" },
      { tag: "a", id: null, text: "Read more" },
    ]);
    expect(entries).toHaveLength(7);
    expect(entries[6].tag).toBe("body");
    for (const entry of entries) {
      expect(Object.keys(entry).sort()).toEqual(["id", "tag", "text"]);
    }
  }, 120000);

  // Criterion 2 (reproduces #355 at host level): consecutive presses inside a
  // cross-origin iframe or an open shadow root report the host element again;
  // the walk must continue past the repeats, recording each host once.
  test("focus walk continues through iframe and shadow hosts", async () => {
    const b = await sharedBrowser();
    const inner = await serveFiles({
      "index.html": page("<button>Inside one</button><button>Inside two</button>"),
    });
    const outer = await serveFiles({
      "index.html": page(
        '<a href="/before">Before iframe</a>' +
          '<iframe src="' + inner.origin + '/" width="200" height="100"></iframe>' +
          '<a href="/after">After iframe</a>' +
          "<x-host></x-host>" +
          '<a href="/end">End</a>' +
          "<script>" +
          "const h = document.querySelector('x-host').attachShadow({mode:'open'});" +
          "h.innerHTML='<button>Shadow one</button><button>Shadow two</button>';" +
          "</script>",
      ),
    });
    const measured = await pageMeasure.measurePage(b, outer.origin + "/", 1440);
    const entries = focusEntries(measured);
    const byText = (text: string): number =>
      entries.findIndex((e) => e.tag === "a" && e.text === text);
    const iframes = entries.filter((e) => e.tag === "iframe");
    const hosts = entries.filter((e) => e.tag === "x-host");
    expect(iframes).toHaveLength(1);
    expect(hosts).toHaveLength(1);
    expect(byText("Before iframe")).toBe(0);
    expect(byText("After iframe")).toBeGreaterThan(entries.indexOf(iframes[0]));
    expect(byText("End")).toBeGreaterThan(entries.indexOf(hosts[0]));
  }, 120000);

  // Criterion 3: the 20-Tab-press bound is unchanged.
  test("focus walk stops at the 20-press bound", async () => {
    const b = await sharedBrowser();
    const links = Array.from(
      { length: 25 },
      (_, i) => '<a href="/l' + i + '">Link ' + (i + 1) + "</a>",
    ).join("");
    const server = await serveFiles({ "index.html": page(links) });
    const measured = await pageMeasure.measurePage(b, server.origin + "/", 1440);
    const entries = focusEntries(measured);
    expect(entries).toHaveLength(20);
    expect(entries.map((e) => e.text)).toEqual(
      Array.from({ length: 20 }, (_, i) => "Link " + (i + 1)),
    );
  }, 120000);

  // Criterion 4: the walk leaves nothing on the page. afterScreenshot reads
  // the body before the walk; beforeScriptOff observes after it.
  test("focus walk leaves no window state and no DOM change", async () => {
    const b = await sharedBrowser();
    const server = await serveFiles({ "index.html": readMorePage });
    const measured = await pageMeasure.measurePage(b, server.origin + "/", 1440, {
      afterScreenshot: async (browserArg, target) => ({
        page_before_walk: await pageMeasure.evalOnPage(
          browserArg,
          target,
          "JSON.stringify(document.body.innerHTML)",
        ),
      }),
      beforeScriptOff: async (browserArg, target) => ({
        page_after_walk: await pageMeasure.evalOnPage(
          browserArg,
          target,
          "JSON.stringify({ key: Symbol.for('tamdoma.pageMeasure.focusWalk') in window, html: document.body.innerHTML })",
        ),
      }),
    });
    const after = measured.page_after_walk as { key: boolean; html: string };
    expect(after.key).toBe(false);
    expect(after.html).toBe(measured.page_before_walk);
  }, 120000);

  // Criterion 5: focus returning to an element recorded earlier ends the walk
  // before that press is recorded. Criterion 1's wrap to the first link shows
  // it; the single-control page repeats it for an element that shares its
  // label with no other control.
  test("focus walk stops when focus returns to a visited element", async () => {
    const b = await sharedBrowser();
    const server = await serveFiles({
      "index.html": page('<a href="/only">Only</a>'),
    });
    const measured = await pageMeasure.measurePage(b, server.origin + "/", 1440);
    const entries = focusEntries(measured);
    expect(entries).toHaveLength(2);
    expect(entries[0]).toEqual({ tag: "a", id: null, text: "Only" });
    expect(entries[1].tag).toBe("body");
  }, 120000);
});
