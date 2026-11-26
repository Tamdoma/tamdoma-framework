import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as pageMeasure from "./page-measure.mjs";
import { serveStatic } from "./static-http.mjs";
import { loadSiteInputs } from "../../dev-render-satellite/scripts/site-dist";
import { packageNav, packageNavLinksHtml } from "../../dev-render-satellite/scripts/site-package-render";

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

// satellite-test-waits criterion 2: the tests below inject a short bound;
// these two checks fail if the real default values the rest of the suite
// and every other caller runs with ever change.
test("page-measure keeps its real operation and launch default bounds", () => {
  expect(pageMeasure.OP_TIMEOUT_MS).toBe(30000);
  expect(pageMeasure.LAUNCH_TIMEOUT_MS).toBe(15000);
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
      expect(fit1440).toEqual({
        form: "inline",
        wrapped: false,
        broken_labels: 0,
        label_lines: [],
        overflow_px: 0,
        links: 3,
        rows: 1,
      });

      const fit1024 = await pageMeasure.measureHeaderFit(
        browser,
        url,
        1024,
        800,
        null,
      );
      // Menu mode at 1024: the closed menu's list stays hidden and its
      // toggle is the only desktop nav surface.
      expect(fit1024).toEqual({
        form: "collapsed",
        wrapped: false,
        broken_labels: 0,
        label_lines: [],
        overflow_px: 0,
        links: 0,
        rows: 0,
      });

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
      expect(fitWide.form).toBe("inline");
      expect(fitWide.wrapped).toBe(false);
      expect(fitWide.rows).toBe(1);
      expect(fitWide.links).toBe(12);
      expect(fitWide.overflow_px).toBeGreaterThan(0);

      // package-desktop-nav: the desktop nav form set. Each variant is the
      // same fixture page restyled; hooks stay document-scope (pooled uls,
      // nav.site-nav, details.site-menu) deduped by element.

      // A single-column rail passes wrapped:false even with many rows.
      writeFileSync(
        join(root, "rail.html"),
        FIXTURE_HTML.replace(
          '<nav aria-label="Site">',
          '<nav class="site-nav" aria-label="Site">',
        ).replace(
          "@media (min-width: 70rem) {",
          "@media all {",
        ).replace(
          "</style>",
          ".site-header .site-menu nav ul { display: block; } .site-header nav li { display: block; } </style>",
        ),
      );
      const rail = await pageMeasure.measureHeaderFit(
        browser,
        server.origin + "/rail.html",
        1440,
        800,
        null,
      );
      expect(rail.form).toBe("inline");
      expect(rail.wrapped).toBe(false);
      expect(rail.links).toBe(3);
      expect(rail.rows).toBeGreaterThan(1);

      // A bar whose items wrap to a second row reports wrapped.
      writeFileSync(
        join(root, "wrapped.html"),
        FIXTURE_HTML.replace(
          "</style>",
          ".site-header > .container { max-width: 10rem; flex-wrap: wrap; } .site-header .site-menu nav ul { flex-wrap: wrap; max-width: 3.5rem; } </style>",
        ),
      );
      const wrapped = await pageMeasure.measureHeaderFit(
        browser,
        server.origin + "/wrapped.html",
        1440,
        800,
        null,
      );
      expect(wrapped.form).toBe("inline");
      expect(wrapped.wrapped).toBe(true);
      expect(wrapped.rows).toBeGreaterThan(1);

      // One label split mid-word across two rows: broken_labels without a
      // wrapped list (single item cannot share a row).
      writeFileSync(
        join(root, "broken-label.html"),
        FIXTURE_HTML.replace(
          '<li><a href="/a">A</a></li><li><a href="/b">B</a></li><li><a href="/c">C</a></li>',
          '<li><a href="/a">Antidisestablishment</a></li>',
        ).replace(
          "</style>",
          ".site-header nav a { display: inline-block; max-width: 3.5ch; overflow-wrap: anywhere; } </style>",
        ),
      );
      const broken = await pageMeasure.measureHeaderFit(
        browser,
        server.origin + "/broken-label.html",
        1440,
        800,
        null,
      );
      expect(broken.form).toBe("inline");
      expect(broken.wrapped).toBe(false);
      expect(broken.broken_labels).toBe(1);

      // The {{{nav_links}}} list beside the visible collapsed toggle is the
      // forbidden both form.
      writeFileSync(
        join(root, "both.html"),
        FIXTURE_HTML.replace(
          "</details>",
          '</details><nav class="site-nav"><ul><li><a class="text-role-link" href="/a">A</a></li><li><a class="text-role-link" href="/b">B</a></li></ul></nav>',
        ).replace("min-width: 70rem", "min-width: 999rem"),
      );
      const both = await pageMeasure.measureHeaderFit(
        browser,
        server.origin + "/both.html",
        1440,
        800,
        null,
      );
      expect(both).toEqual({
        form: "both",
        wrapped: false,
        broken_labels: 0,
        label_lines: [],
        overflow_px: 0,
        links: 2,
        rows: 1,
      });

      // A nav.site-nav inside the menu counts once across the three hooks.
      writeFileSync(
        join(root, "dedup.html"),
        FIXTURE_HTML.replace(
          '<nav aria-label="Site">',
          '<nav class="site-nav" aria-label="Site">',
        ).replace("min-width: 70rem", "min-width: 1rem"),
      );
      const dedup = await pageMeasure.measureHeaderFit(
        browser,
        server.origin + "/dedup.html",
        1440,
        800,
        null,
      );
      expect(dedup.form).toBe("inline");
      expect(dedup.links).toBe(3);
      expect(dedup.rows).toBe(1);
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 240000);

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

  // anchor-visible-target: captureAnchor picks the first rendered-visible
  // h2[id] at the final viewport, not the first h2 id in the HTML source.
  // A CSS-hidden first heading yields a capture on the next visible one;
  // all-hidden still measures the passed (source-first) id and reports the
  // truth; visible-first-kept still lands on the source-first heading.
  test("anchor capture targets the first rendered-visible h2, not the first in source", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-hidden-h2-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    try {
      // Hidden-first plus a second heading hidden only at the capture
      // viewport: the pick must run after setViewport, at 1440 sec-3 is the
      // first visible h2 while under the ~780px default viewport sec-2 is.
      writeFileSync(
        join(root, "hidden-first.html"),
        FIXTURE_HTML.replace(
          "h1, h2, h3, [id] { scroll-margin-top: 6rem; }",
          "h1, h2, h3, [id] { scroll-margin-top: 6rem; } " +
            "#sec-1 { display: none; } " +
            "@media (min-width: 1200px) { #sec-2 { display: none; } }",
        ).replace(
          '<h2 id="sec-2">Section 2</h2>',
          '<h2 id="sec-2">Section 2</h2><div class="tall"></div>' +
            '<h2 id="sec-3">Section 3</h2>',
        ),
      );
      const visible = await pageMeasure.captureAnchor(
        browser,
        server.origin + "/hidden-first.html",
        "sec-1",
        1440,
        800,
        null,
      );
      // target_visible needs a painted rect inside the viewport: only the
      // fragment navigation to sec-3 can produce it (no hash or the hidden
      // sec-1 hash both report false).
      expect(visible).toEqual({ target_visible: true, covered_by_pinned: false });
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 120000);

  test("anchor capture keeps the first visible h2 when it is the covered target", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-first-covered-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    try {
      // First visible lands under the pinned header (sec-1 alone loses its
      // scroll-margin) while a later heading measures clear: kept
      // first-in-order behaviour reports covered on sec-1.
      writeFileSync(
        join(root, "first-covered.html"),
        FIXTURE_HTML.replace(
          "h1, h2, h3, [id] { scroll-margin-top: 6rem; }",
          "h1, h2, h3, [id] { scroll-margin-top: 6rem; } #sec-1 { scroll-margin-top: 0; }",
        ),
      );
      const firstCovered = await pageMeasure.captureAnchor(
        browser,
        server.origin + "/first-covered.html",
        "sec-1",
        1440,
        800,
        null,
      );
      expect(firstCovered).toEqual({ target_visible: true, covered_by_pinned: true });
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 120000);

  test("anchor capture reports the truth when every h2 id is hidden", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-all-hidden-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    try {
      // Every h2 hidden: the capture still navigates to the passed
      // source-first id and reports the truth. A hashchange beacon proves
      // which fragment the browser navigated to: the server's request log
      // carries it, a missing or wrong fragment sends nothing or the other
      // id's beacon. sendBeacon outlives the capture closing its tab, which
      // a :target image fetch does not (#847).
      writeFileSync(
        join(root, "all-hidden.html"),
        FIXTURE_HTML.replace(
          "h1, h2, h3, [id] { scroll-margin-top: 6rem; }",
          "h2[id] { visibility: hidden; }",
        ).replace(
          "</main></body></html>",
          '</main><script>addEventListener("hashchange", () => navigator.sendBeacon("/hit-" + location.hash.slice(1) + ".png"));</script></body></html>',
        ),
      );
      const allHidden = await pageMeasure.captureAnchor(
        browser,
        server.origin + "/all-hidden.html",
        "sec-1",
        1440,
        800,
        null,
      );
      expect(allHidden.target_visible).toBe(false);
      const deadline = Date.now() + 2000;
      while (
        !server.requests.some((request) => request.path === "/hit-sec-1.png") &&
        Date.now() < deadline
      ) {
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      const paths = server.requests.map((request) => request.path);
      expect(paths).toContain("/hit-sec-1.png");
      expect(paths).not.toContain("/hit-sec-2.png");
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 120000);

  // instant-capture-scroll criterion 1: on html{scroll-behavior:smooth} the
  // captures must read the destination, not the mid-animation page. The
  // anchor capture lands at its fragment target instantly (target_visible,
  // not covered), the scrolled capture reports the rounded 1.5-viewport
  // scroll_y — and on a too-short page the browser-clamped destination —
  // and a target planted under the pinned header on a smooth page still
  // reports covered. 800px viewport: 1.5 viewports = 1200; one .tall div
  // (1400px) clamps at 1400-800 = 600.
  test("smooth scroll pages land at the destination in anchor and scrolled captures", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-smooth-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    try {
      writeFileSync(
        join(root, "smooth.html"),
        FIXTURE_HTML.replace(
          "body { margin: 0; font-family: sans-serif; }",
          "html { scroll-behavior: smooth; } body { margin: 0; font-family: sans-serif; }",
        ),
      );
      // A 1400px page on an 800px viewport: the 1200px instant scroll clamps
      // at exactly 1400-800=600. Plain markup keeps the height deterministic
      // (the FIXTURE_HTML variant carries h2 margins that pushed it to 1518).
      writeFileSync(
        join(root, "smooth-short.html"),
        [
          "<!doctype html><html><head><style>",
          "html { scroll-behavior: smooth; }",
          "body { margin: 0; }",
          "header.site-header { position: sticky; top: 0; height: 50px; background: #fff; }",
          ".tall { height: 1350px; }", // 50 header + 1350 = 1400 total
          "</style></head><body>",
          '<header class="site-header"></header>',
          '<div class="tall"></div>',
          "</body></html>",
        ].join("\n"),
      );
      writeFileSync(
        join(root, "smooth-covered.html"),
        FIXTURE_HTML.replace(
          "body { margin: 0; font-family: sans-serif; }",
          "html { scroll-behavior: smooth; } body { margin: 0; font-family: sans-serif; }",
        ).replace(
          "h1, h2, h3, [id] { scroll-margin-top: 6rem; }",
          "h1, h2, h3, [id] { scroll-margin-top: 6rem; } #sec-1 { scroll-margin-top: 0; }",
        ),
      );

      const anchor = await pageMeasure.captureAnchor(
        browser,
        server.origin + "/smooth.html",
        "sec-2",
        1440,
        800,
        join(root, "anchor-smooth.png"),
      );
      expect(anchor).toEqual({ target_visible: true, covered_by_pinned: false });
      expect(existsSync(join(root, "anchor-smooth.png"))).toBe(true);

      const scrolled = await pageMeasure.captureScrolled(
        browser,
        server.origin + "/smooth.html",
        1440,
        800,
        join(root, "scrolled-smooth.png"),
      );
      expect(scrolled.scroll_y).toBe(1200);
      expect(scrolled.pinned_visible).toBe(true);
      expect(existsSync(join(root, "scrolled-smooth.png"))).toBe(true);

      const clamped = await pageMeasure.captureScrolled(
        browser,
        server.origin + "/smooth-short.html",
        1440,
        800,
        null,
      );
      expect(clamped.scroll_y).toBe(600);

      const covered = await pageMeasure.captureAnchor(
        browser,
        server.origin + "/smooth-covered.html",
        "sec-1",
        1440,
        800,
        null,
      );
      expect(covered).toEqual({ target_visible: true, covered_by_pinned: true });
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 240000);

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
    // Injected bound (satellite-test-waits): the same scenario with every
    // delay scaled to it. The default OP_TIMEOUT_MS keeps its own check.
    const bound = 4000;
    const op = { opTimeoutMs: bound };
    const t0 = Date.now();
    await withStubEnv(root, {
      "eval slow": { delay: bound + 1000, stdout: "LATE" },
      "eval ping": { delay: 30, stdout: "PONG" },
      "eval across": { delay: 1000, stdout: "ACROSS-OK" },
    }, async () => {
      const slow = pageMeasure.bcOk(runtimeDir, ["eval", "slow"], op).then(
        () => "resolved",
        (e: unknown) => String(e instanceof Error ? e.message : e),
      );
      // Productive traffic keeps the session alive while the slow request
      // ages out: answers reset the silence window.
      const pings: Promise<string>[] = [];
      for (let i = 0; i < 4; i += 1) {
        await new Promise((r) => setTimeout(r, bound / 4));
        pings.push(pageMeasure.bcOk(runtimeDir, ["eval", "ping"], op));
      }
      const slowResult = await slow;
      expect(slowResult).not.toBe("resolved");
      expect(slowResult).toContain("blepsis eval failed");
      expect(Date.now() - t0).toBeGreaterThanOrEqual(bound - 500);
      expect(Date.now() - t0, "injected bound applied").toBeLessThan(bound + 4000);
      // The slow reply lands at ~bound+1 s, after its request already
      // settled (~bound). `across` is dispatched at ~bound+0.3 s and stays
      // pending until ~bound+1.3 s, so it is in flight across that arrival:
      // the late reply must be discarded by its settled id — a misdelivered
      // reply would resolve `across` with LATE, and one that counted as an
      // answer would mask silence. The sibling's own reply still arrives and
      // the session stays productive.
      await new Promise((r) => setTimeout(r, 300));
      const across = await pageMeasure.bcOk(runtimeDir, ["eval", "across"], op);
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
    // Silent session: every request dropped except the revival op. Injected
    // bound (satellite-test-waits): the same sequence against a 3 s window;
    // the default OP_TIMEOUT_MS keeps its own check.
    const silentDir = join(root, "rt-silent");
    mkdirSync(silentDir);
    const t0 = Date.now();
    await withStubEnv(root, { "*": { drop: true }, "eval revived": { stdout: "REVIVED" } }, async () => {
      const op = { opTimeoutMs: 3000 };
      await expect(pageMeasure.bcOk(silentDir, ["open_tab", "about:blank"], op))
        .rejects.toThrow(/blepsis open_tab failed/);
      // open_tab is in today's retry set, but an unanswered (ambiguous)
      // failure must never replay — and a fresh serve answers the next op.
      const revived = await pageMeasure.bcOk(silentDir, ["eval", "revived"], op);
      expect(revived).toBe("REVIVED");
    });
    expect(Date.now() - t0, "injected bound applied to the silent leg").toBeLessThan(15000);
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

// ---------------------------------------------------------------------------
// package-chrome-measure: renderer 1.12.0+ package chrome measured through
// renderer-owned hooks only. PKG_MENU is the emitter itself — a test reads
// the source, never keeps a hand copy (scriptless-menu LR-5, standing
// design). Pooled parity stays on FIXTURE_HTML plus the 1.11.x
// brand/strapline variant.
// ---------------------------------------------------------------------------

const PKG_MENU = (await import("../../dev-render-satellite/scripts/site-package-render")).packageMenuHtml(
  [
    { urlPath: "/services", title: "Services", depth: 0, children: [] },
    { urlPath: "/about", title: "About", depth: 0, children: [] },
    { urlPath: "/contact", title: "Contact", depth: 0, children: [] },
  ],
  "Menu",
);

const PKG_HEADER = (brand: string): string =>
  '<header class="masthead">' +
  '<a class="utility" href="/tel">Call now</a>' +
  brand +
  PKG_MENU +
  "</header>";

const PKG_PAGE = (css: string, body: string, header = PKG_HEADER('<a href="/"><img class="site-logo" src="/logo.svg" width="120" height="24" alt="">Mesa Verde</a>')): string =>
  [
    "<!doctype html><html><head><style>",
    "body { margin: 0; font-family: sans-serif; }",
    "header.masthead { display: flex; align-items: center; gap: 1rem; padding: 0.5rem 1rem; position: sticky; top: 0; background: #fff; }",
    ".site-menu > summary { list-style: none; cursor: pointer; min-height: 2.75rem; display: inline-flex; align-items: center; }",
    ".site-menu > summary::-webkit-details-marker { display: none; }",
    "@media (min-width: 70rem) {",
    "  .site-menu > summary { display: none; }",
    "  .site-menu::details-content { content-visibility: visible !important; }",
    "  .site-menu > ul { display: flex; gap: 1rem; list-style: none; margin: 0; padding: 0; }",
    "}",
    "h1, h2, h3, [id] { scroll-margin-top: 6rem; }",
    ".tall { height: 1400px; }",
    css,
    "</style></head><body>",
    header,
    "<main>",
    '<div class="tall"></div>',
    '<h2 id="sec-1">Section 1</h2>',
    '<div class="tall"></div>',
    '<h2 id="sec-2">Section 2</h2>',
    body,
    "</main></body></html>",
  ].join("\n");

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

// ---------------------------------------------------------------------------
// package-chrome-measure cases (brief criteria 1-4). One shared launch; all
// fixtures are served through serveStatic like the pooled cases above. When
// PM_ARTIFACT_DIR is set each case also keeps its PNG and measured JSON
// there (the implementation report names that path); otherwise screenshots
// are skipped.
// ---------------------------------------------------------------------------

const PM_ARTIFACT_DIR = process.env.PM_ARTIFACT_DIR ?? "";
if (PM_ARTIFACT_DIR !== "") mkdirSync(PM_ARTIFACT_DIR, { recursive: true });
const artifactPng = (name: string): string | null =>
  PM_ARTIFACT_DIR === "" ? null : join(PM_ARTIFACT_DIR, `${name}.png`);
const artifactJson = async (
  name: string,
  value: unknown,
): Promise<void> => {
  if (PM_ARTIFACT_DIR === "") return;
  writeFileSync(
    join(PM_ARTIFACT_DIR, `${name}.json`),
    `${JSON.stringify(value, null, 2)}\n`,
  );
};

describe("package chrome measurement", () => {
  let browser: Awaited<ReturnType<typeof pageMeasure.launchIsolatedBrowser>> | null = null;
  let server: Awaited<ReturnType<typeof serveStatic>> | null = null;
  let root = "";

  const setup = async (): Promise<{
    b: Awaited<ReturnType<typeof pageMeasure.launchIsolatedBrowser>>;
    url: (page: string) => string;
  }> => {
    if (browser === null) {
      root = mkdtempSync(join(tmpdir(), "pm-package-"));
      browser = await pageMeasure.launchIsolatedBrowser();
      server = await serveStatic(root, null);
      writeFileSync(
        join(root, "logo.svg"),
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 24"><rect width="120" height="24"/></svg>',
      );
      // Criterion 1: utility link before the brand, the menu emitted exactly
      // as packageMenuHtml writes it (bare ul + self-locating script).
      writeFileSync(join(root, "index.html"), PKG_PAGE("", '<div class="tall"></div>'));
      // Menu mode: the same package page with the desktop row override
      // removed, so the closed menu's ul stays hidden at desktop widths.
      writeFileSync(
        join(root, "menumode.html"),
        PKG_PAGE("", '<div class="tall"></div>').replace(
          /@media \(min-width: 70rem\) \{[^@]*\}\n/,
          "",
        ),
      );
      // Criterion 3: the same menu emitted inside a plain div — no header,
      // no .site-* class anywhere.
      writeFileSync(
        join(root, "noheader.html"),
        [
          "<!doctype html><html><head><style>",
          "body { margin: 0; font-family: sans-serif; }",
          ".chrome { display: flex; gap: 1rem; padding: 0.5rem 1rem; position: sticky; top: 0; background: #fff; }",
          ".site-menu > summary { list-style: none; cursor: pointer; min-height: 2.75rem; display: inline-flex; align-items: center; }",
          ".site-menu > summary::-webkit-details-marker { display: none; }",
          ".tall { height: 1400px; }",
          "</style></head><body>",
          '<div class="chrome"><a href="/">Mesa Verde</a>' + PKG_MENU + "</div>",
          '<main><div class="tall"></div><h2 id="sec-1">Section</h2></main>',
          "</body></html>",
        ].join("\n"),
      );
      // A page with no menu at all: the missing-chrome early return.
      writeFileSync(
        join(root, "nomenu.html"),
        [
          "<!doctype html><html><head><style>body { margin: 0; }</style></head><body>",
          '<div class="chrome"><a href="/">Mesa Verde</a></div>',
          "<main><p>no menu</p></main>",
          "</body></html>",
        ].join("\n"),
      );
      // Pooled parity: 1.11.x brand link with img.site-mark + span.brand-text
      // and a strapline sibling that must stay out of brand_text.
      writeFileSync(
        join(root, "pooled.html"),
        FIXTURE_HTML.replace(
          '<a href="/">Brand</a>',
          '<a href="/"><img class="site-mark" src="/favicon.png" alt=""><span class="brand-text">Mesa Verde</span></a>' +
            '<p class="brand-strapline">Mesa Verde - Tucson</p>',
        ),
      );
      // Pooled order: .site-topbar wins over .site-header; hidden on small
      // screens per the pooled stylesheet (.site-topbar + .site-header).
      writeFileSync(
        join(root, "topbar.html"),
        FIXTURE_HTML.replace(
          '<header class="site-header" data-behaviour="pinned"><div class="container">',
          '<header class="site-topbar"><div class="container"><a href="/">Topbar brand</a></div></header>' +
            '<header class="site-header"><div class="container">',
        ).replace(
          "body { margin: 0; font-family: sans-serif; }",
          "body { margin: 0; font-family: sans-serif; } .site-topbar { position: sticky; top: 0; } @media (max-width: 70rem) { .site-topbar + .site-header { display: none; } }",
        ),
      );
      // A .site-topbar with no sticky rule: computed-static, not pinned.
      writeFileSync(
        join(root, "statictopbar.html"),
        FIXTURE_HTML.replace(
          '<header class="site-header" data-behaviour="pinned"><div class="container">',
          '<header class="site-topbar"><div class="container">',
        ).replace(' class="site-header"', ' class="x-site-header"'),
      );
      // Defect pages (criterion 2), all package chrome.
      writeFileSync(
        join(root, "covered-toggle.html"),
        PKG_PAGE(
          "#veil { position: fixed; top: 0; left: 0; right: 0; height: 4rem; background: #fff; z-index: 99; }",
          '<div id="veil"></div><div class="tall"></div>',
        ),
      );
      writeFileSync(
        join(root, "clipped-text.html"),
        PKG_PAGE(
          "header.masthead .brand { display: block; max-width: 60px; overflow: hidden; white-space: nowrap; }",
          '<div class="tall"></div>',
          PKG_HEADER('<span class="brand">A much longer brand name</span>'),
        ),
      );
      writeFileSync(
        join(root, "clipped-mixed.html"),
        PKG_PAGE(
          "header.masthead { max-width: 200px; overflow: hidden; }",
          '<div class="tall"></div>',
          PKG_HEADER(
            '<a href="/"><img class="site-logo" src="/logo.svg" width="120" height="24" alt=""></a>' +
              '<span class="adjacent">Mesa Verde Plumbing - Tucson</span>',
          ),
        ),
      );
      writeFileSync(
        join(root, "unreachable-link.html"),
        PKG_PAGE(
          "",
          '<div class="tall"></div>',
        ).replace('<a class="text-role-link" href="/contact">Contact</a>', '<a class="text-role-link" tabindex="-1" href="/contact">Contact</a>'),
      );
      writeFileSync(
        join(root, "covered-anchor.html"),
        PKG_PAGE(
          "h1, h2, h3, [id] { scroll-margin-top: 0; }",
          '<div class="tall"></div>',
        ),
      );
      // A summary whose activation is cancelled: the menu can neither open
      // nor report a clean tap-close. (The veil fixture cannot model this —
      // the open probe uses a synthetic element click that ignores paint
      // order; a cancelled activation is the same stays-closed state the
      // failure path measures.)
      writeFileSync(
        join(root, "covered-summary.html"),
        PKG_PAGE(
          "",
          '<div class="tall"></div><script>' +
            'document.querySelector("details.site-menu > summary")' +
            '.addEventListener("click", function (event) { event.preventDefault(); });' +
            "</script>",
        ),
      );
    }
    return {
      b: browser,
      url: (page: string) => `${(server as Awaited<ReturnType<typeof serveStatic>>).origin}/${page}`,
    };
  };

  afterAll(async () => {
    if (server !== null) await server.close();
    if (browser !== null) await pageMeasure.closeBrowser(browser);
    if (root !== "") rmSync(root, { recursive: true, force: true });
  });

  test("package chrome measures menu, brand, fit and pinned through renderer-owned hooks", async () => {
    const { b, url } = await setup();

    const menu = await pageMeasure.captureMenuOpen(
      b,
      url("index.html"),
      390,
      844,
      artifactPng("pkg-menu-open"),
    );
    await artifactJson("pkg-menu-open", menu);
    expect(menu.open).toBe(true);
    expect(menu.controls).toBe(4);
    expect(menu.last_link_visible).toBe(true);
    expect(menu.closes).toEqual({ tap: { closed: true, focus_on_toggle: true } });
    expect(menu.js_off).toEqual({ opens: true, closes: true });

    for (const width of [360, 390]) {
      const phone = await pageMeasure.measurePhoneHeader(
        b,
        url("index.html"),
        width,
        800,
        artifactPng(`pkg-header-${width}`),
      );
      await artifactJson(`pkg-header-${width}`, phone);
      expect(phone.toggle_visible).toBe(true);
      expect(phone.brand_clipped).toBe(false);
      expect(phone.brand_text).toContain("Mesa Verde");
      // The renderer menu script sits inside the header: its text must not
      // enter brand_text.
      expect(phone.brand_text).not.toContain("var menu");
      expect(phone.brand_text).not.toContain("addEventListener");
      expect(phone.overflow_x_px).toBe(0);
    }

    const fit = await pageMeasure.measureHeaderFit(b, url("index.html"), 1440, 800, artifactPng("pkg-fit-1440"));
    await artifactJson("pkg-fit-1440", fit);
    expect(fit).toEqual({
      form: "inline",
      wrapped: false,
      broken_labels: 0,
      label_lines: [],
      overflow_px: 0,
      links: 3,
      rows: 1,
    });

    const scrolled = await pageMeasure.captureScrolled(b, url("index.html"), 1440, 800, artifactPng("pkg-scrolled"));
    await artifactJson("pkg-scrolled", scrolled);
    expect(scrolled.pinned_visible).toBe(true);

    const anchor = await pageMeasure.captureAnchor(b, url("index.html"), "sec-2", 1440, 800, artifactPng("pkg-anchor"));
    await artifactJson("pkg-anchor", anchor);
    expect(anchor.target_visible).toBe(true);
    expect(anchor.covered_by_pinned).toBe(false);
  }, 240000);

  test("a covered package toggle reports toggle_visible false with the brand still measured", async () => {
    const { b, url } = await setup();
    const covered = await pageMeasure.measurePhoneHeader(b, url("covered-toggle.html"), 390, 800, artifactPng("pkg-covered-toggle"));
    await artifactJson("pkg-covered-toggle", covered);
    // The header is identified (brand text present); the false verdict is
    // the paint-cover check, not unidentified chrome.
    expect(covered.brand_text).toContain("Mesa Verde");
    expect(covered.toggle_visible).toBe(false);
  }, 120000);

  test("clipped package brand text reports brand_clipped with its ancestors", async () => {
    const { b, url } = await setup();
    const clippedText = await pageMeasure.measurePhoneHeader(b, url("clipped-text.html"), 390, 800, artifactPng("pkg-clipped-text"));
    await artifactJson("pkg-clipped-text", clippedText);
    expect(clippedText.brand_clipped).toBe(true);
    expect(clippedText.clip_ancestors.length).toBeGreaterThan(0);
    expect(clippedText.brand_text).toContain("longer brand name");

    const clippedMixed = await pageMeasure.measurePhoneHeader(b, url("clipped-mixed.html"), 390, 800, artifactPng("pkg-clipped-mixed"));
    await artifactJson("pkg-clipped-mixed", clippedMixed);
    expect(clippedMixed.brand_clipped).toBe(true);
    expect(clippedMixed.clip_ancestors.length).toBeGreaterThan(0);
    expect(clippedMixed.brand_text).toContain("Mesa Verde");
  }, 120000);

  test("an unreachable last package menu link reports last_link_visible false", async () => {
    const { b, url } = await setup();
    const unreachable = await pageMeasure.captureMenuOpen(b, url("unreachable-link.html"), 390, 844, artifactPng("pkg-unreachable"));
    await artifactJson("pkg-unreachable", unreachable);
    expect(unreachable.open).toBe(true);
    expect(unreachable.last_link_visible).toBe(false);

    const coveredAnchor = await pageMeasure.captureAnchor(b, url("covered-anchor.html"), "sec-2", 1440, 800, artifactPng("pkg-covered-anchor"));
    await artifactJson("pkg-covered-anchor", coveredAnchor);
    expect(coveredAnchor.target_visible).toBe(true);
    expect(coveredAnchor.covered_by_pinned).toBe(true);
  }, 240000);

  test("a covered package menu toggle reports closed false, never a clean close", async () => {
    const { b, url } = await setup();
    const coveredSummary = await pageMeasure.captureMenuOpen(b, url("covered-summary.html"), 390, 844, artifactPng("pkg-covered-summary"));
    await artifactJson("pkg-covered-summary", coveredSummary);
    // A toggle that cannot open the menu reports closed:false, never a
    // clean close.
    expect(coveredSummary.open).toBe(false);
    expect(coveredSummary.closes.tap.closed).toBe(false);
  }, 240000);

  test("a menu outside any header fails every header measurement", async () => {
    const { b, url } = await setup();

    const phone = await pageMeasure.measurePhoneHeader(b, url("noheader.html"), 390, 800, artifactPng("noheader-390"));
    await artifactJson("noheader-390", phone);
    expect(phone.toggle_visible).toBe(false);
    expect(phone.brand_text).toBe("");

    const fit = await pageMeasure.measureHeaderFit(b, url("noheader.html"), 1440, 800, artifactPng("noheader-fit"));
    await artifactJson("noheader-fit", fit);
    // Renderer hooks are document-scope: the closed menu still measures
    // collapsed even though no header element wraps it.
    expect(fit).toEqual({
      form: "collapsed",
      wrapped: false,
      broken_labels: 0,
      label_lines: [],
      overflow_px: 0,
      links: 0,
      rows: 0,
    });

    // A page with no nav hooks at all reports form none.
    const fitNone = await pageMeasure.measureHeaderFit(b, url("nomenu.html"), 1440, 800, artifactPng("nomenu-fit"));
    await artifactJson("nomenu-fit", fitNone);
    expect(fitNone).toEqual({
      form: "none",
      wrapped: false,
      broken_labels: 0,
      label_lines: [],
      overflow_px: 0,
      links: 0,
      rows: 0,
    });

    const menu = await pageMeasure.captureMenuOpen(b, url("noheader.html"), 390, 844, artifactPng("noheader-menu"));
    await artifactJson("noheader-menu", menu);
    expect(menu.open).toBe(true);

    // No menu at all: the missing-target shape is returned, never thrown.
    const nomenu = await pageMeasure.captureMenuOpen(b, url("nomenu.html"), 390, 844, null);
    expect(nomenu).toEqual({
      open: false,
      controls: 0,
      last_link_visible: false,
      closes: { tap: { closed: false, focus_on_toggle: false } },
      js_off: { opens: false, closes: false },
    });
  }, 240000);

  test("pooled two-bar header measures the sibling desktop nav row", async () => {
    const { b, url } = await setup();
    const fit = await pageMeasure.measureHeaderFit(b, url("topbar.html"), 1440, 800, null);
    expect(fit).toEqual({
      form: "inline",
      wrapped: false,
      broken_labels: 0,
      label_lines: [],
      overflow_px: 0,
      links: 3,
      rows: 1,
    });
  }, 120000);

  test("pooled header keeps the anchor brand rule and measures unchanged", async () => {
    const { b, url } = await setup();

    // .site-header takes the pooled brand rule: the strapline sibling stays
    // out of brand_text.
    const pooled = await pageMeasure.measurePhoneHeader(b, url("pooled.html"), 390, 800, artifactPng("pooled-390"));
    await artifactJson("pooled-390", pooled);
    expect(pooled.brand_text).toBe("Mesa Verde");
    expect(pooled.brand_text).not.toContain("Tucson");

    // .site-topbar wins over .site-header: its own brand is measured.
    const topbar = await pageMeasure.measurePhoneHeader(b, url("topbar.html"), 390, 800, artifactPng("topbar-390"));
    await artifactJson("topbar-390", topbar);
    expect(topbar.brand_text).toBe("Topbar brand");

    // A static .site-topbar is not pinned under the computed rule.
    const scrolled = await pageMeasure.captureScrolled(b, url("statictopbar.html"), 1440, 800, artifactPng("statictopbar-scrolled"));
    await artifactJson("statictopbar-scrolled", scrolled);
    expect(scrolled.pinned_visible).toBe(false);

    // Package menu mode: the closed menu's list stays hidden and the
    // visible toggle reports collapsed, the form a 1.13.x package shows
    // when its desktop nav is the menu alone.
    const menuMode = await pageMeasure.measureHeaderFit(b, url("menumode.html"), 1440, 800, artifactPng("menumode-fit"));
    await artifactJson("menumode-fit", menuMode);
    expect(menuMode).toEqual({
      form: "collapsed",
      wrapped: false,
      broken_labels: 0,
      label_lines: [],
      overflow_px: 0,
      links: 0,
      rows: 0,
    });
  }, 240000);

  // grouped-site-nav criteria 6+7: the header measure counts top-level
  // items only (a group counted once by its summary, its nested list never
  // a second list), and captureNavGroupsOpen measures each open panel's
  // viewport overflow and hidden links.
  const NAVGROUP_PAGE = (groupOpen: string, panelStyle: string, extraLink: string): string =>
    [
      "<!doctype html><html><head><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><style>",
      "body { margin: 0; font-family: sans-serif; }",
      ".site-header > .container { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }",
      "nav.site-nav > ul { list-style: none; margin: 0; padding: 0; display: flex; gap: 1rem; white-space: nowrap; }",
      "nav.site-nav li { position: relative; }",
      `details.site-nav-group > ul { position: absolute; top: 100%; left: 0; list-style: none; margin: 0; padding: 0.5rem; background: #fff; border: 1px solid #ccc; ${panelStyle} }`,
      "details.site-nav-group > summary { cursor: pointer; white-space: nowrap; }",
      "</style></head><body>",
      '<header class="site-header"><div class="container"><a href="/">Brand</a>',
      '<nav class="site-nav"><ul>',
      '<li><a class="text-role-link" href="/">Home</a></li>',
      '<li><a class="text-role-link" href="/about">About</a></li>',
      `<li><details class="site-nav-group" ${groupOpen}><summary>Water Heater Services</summary><ul>`,
      '<li><a class="text-role-link" href="/water-heater-services">Water Heater Services</a></li>',
      `<li><a class="text-role-link" href="/water-heater-services/iron-horse">Iron Horse</a></li>${extraLink}</ul></details></li>`,
      '<li><a class="text-role-link" href="/contact">Contact</a></li>',
      '<li><details class="site-nav-group"><summary>Plumbing Installation</summary><ul>',
      '<li><a class="text-role-link" href="/plumbing-installation-services">Plumbing Installation</a></li>',
      '<li><a class="text-role-link" href="/plumbing-installation-services/poets-square">Poets Square</a></li></ul></details></li>',
      "</ul></nav></div></header><main>Body</main></body></html>",
    ].join("\n");

  test("nav-group measure counts top-level items only", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-navgroup-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    try {
      // criterion 6 main case: 9 routes in 5 top-level items (2 groups
      // closed). Each top-level item counts once; a group is one item
      // measured by its summary.
      writeFileSync(join(root, "closed.html"), NAVGROUP_PAGE("", "", ""));
      const closed = await pageMeasure.measureHeaderFit(browser, server.origin + "/closed.html", 1024, 800, null);
      expect(closed.form).toBe("inline");
      expect(closed.wrapped).toBe(false);
      expect(closed.links).toBe(5);
      expect(closed.rows).toBe(1);

      // criterion 6 second half: a group held open never turns the fit
      // into 'both' and the open panel's links count neither as items nor
      // as a second row.
      writeFileSync(join(root, "open.html"), NAVGROUP_PAGE("open", "", ""));
      const open = await pageMeasure.measureHeaderFit(browser, server.origin + "/open.html", 1024, 800, null);
      expect(open.form).toBe("inline");
      expect(open.links).toBe(5);
      expect(open.rows).toBe(1);
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 240000);

  test("nav-group capture measures real exclusive groups while each panel is open", async () => {
    const siteRoot = resolve(LIB_DIR, "../../../workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1");
    const site = loadSiteInputs(siteRoot, "site-1", "https://site-1.fixture.test", null);
    const nav = packageNavLinksHtml(packageNav(site));
    const root = mkdtempSync(join(tmpdir(), "page-measure-exclusive-groups-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    const css = "body{margin:0}nav>ul{display:flex;gap:12px;list-style:none}.site-nav-group{position:relative}.site-nav-group>ul{position:absolute;left:0;top:100%;width:210px;background:white;margin:0;padding:0;list-style:none}";
    try {
      writeFileSync(join(root, "fit.html"), `<!doctype html><style>${css}</style>${nav}`);
      const fit = await pageMeasure.captureNavGroupsOpen(browser, server.origin + "/fit.html", 1024, 800, join(root, "fit.png"));
      expect(fit).toEqual({ groups: 2, overflow_px: 0, hidden_links: 0 });

      writeFileSync(join(root, "overflow.html"), `<!doctype html><style>${css}nav>ul>li:nth-child(2)>.site-nav-group>ul{width:2000px}</style>${nav}`);
      const overflow = await pageMeasure.captureNavGroupsOpen(browser, server.origin + "/overflow.html", 1024, 800, null);
      expect(overflow.overflow_px).toBeGreaterThan(0);
      expect(overflow.hidden_links).toBe(0);

      writeFileSync(join(root, "hidden.html"), `<!doctype html><style>${css}nav>ul>li:nth-child(2)>.site-nav-group>ul>li:last-child>a{display:none}</style>${nav}`);
      const hidden = await pageMeasure.captureNavGroupsOpen(browser, server.origin + "/hidden.html", 1024, 800, null);
      expect(hidden).toEqual({ groups: 2, overflow_px: 0, hidden_links: 1 });
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 240000);

  test("nav-group capture opens each group and reports panel overflow and hidden links", async () => {
    const root = mkdtempSync(join(tmpdir(), "page-measure-navgroup-cap-"));
    const browser = await pageMeasure.launchIsolatedBrowser();
    const server = await serveStatic(root, null);
    try {
      // criterion 7 passing half: both panels fit the viewport.
      writeFileSync(join(root, "fit.html"), NAVGROUP_PAGE("", "", ""));
      const fit = await pageMeasure.captureNavGroupsOpen(browser, server.origin + "/fit.html", 1024, 800, null);
      expect(fit).toEqual({ groups: 2, overflow_px: 0, hidden_links: 0 });

      // criterion 7 failing half A: a panel 2000px wide extends past the
      // viewport; its overflow is reported.
      writeFileSync(join(root, "overflow.html"), NAVGROUP_PAGE("", "min-width: 2000px;", ""));
      const overflow = await pageMeasure.captureNavGroupsOpen(browser, server.origin + "/overflow.html", 1024, 800, null);
      expect(overflow.groups).toBe(2);
      expect(overflow.overflow_px).toBeGreaterThan(0);

      // criterion 7 failing half B: a panel link hidden by package CSS is
      // counted.
      writeFileSync(join(root, "hidden.html"), NAVGROUP_PAGE("", "", '<li><a class="text-role-link" href="/ghost" style="display:none">Ghost</a></li>'));
      const hidden = await pageMeasure.captureNavGroupsOpen(browser, server.origin + "/hidden.html", 1024, 800, null);
      expect(hidden.groups).toBe(2);
      expect(hidden.hidden_links).toBe(1);

      // No groups: the zero shape, never a throw.
      writeFileSync(join(root, "none.html"), NAVGROUP_PAGE("", "", "").replace(/<details class="site-nav-group"[\s\S]*?<\/details><\/li>/g, ""));
      const none = await pageMeasure.captureNavGroupsOpen(browser, server.origin + "/none.html", 1024, 800, null);
      expect(none).toEqual({ groups: 0, overflow_px: 0, hidden_links: 0 });
    } finally {
      await server.close();
      await pageMeasure.closeBrowser(browser);
      rmSync(root, { recursive: true, force: true });
    }
  }, 240000);
});

// ---------------------------------------------------------------------------
// capture-settle criteria 1-5: every capture op settles finite
// document-timeline animations and pending fonts before its screenshot and
// layout reads. All fixtures are synthetic pages on real served servers
// through launchIsolatedBrowser. PNG pixels are read with sharp at fixed
// coordinates the fixtures pin. Menu/capture markup is minimal: the settle
// step under test sits between each op's triggering action and its reads, so
// only that gap is modelled.
// ---------------------------------------------------------------------------

const SETTLE_NAVY: [number, number, number] = [32, 64, 128];

const pixelAt = async (
  path: string,
  x: number,
  y: number,
): Promise<{ r: number; g: number; b: number }> => {
  const { data, info } = await sharp(path)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const i = (y * info.width + x) * info.channels;
  return { r: data[i], g: data[i + 1], b: data[i + 2] };
};

const near = (
  pixel: { r: number; g: number; b: number },
  [r, g, b]: [number, number, number],
  tolerance = 25,
): boolean =>
  Math.abs(pixel.r - r) <= tolerance &&
  Math.abs(pixel.g - g) <= tolerance &&
  Math.abs(pixel.b - b) <= tolerance;

describe("capture-settle", () => {
  let browser: Awaited<ReturnType<typeof pageMeasure.launchIsolatedBrowser>> | null = null;
  const servers: Awaited<ReturnType<typeof serveStatic>>[] = [];
  const roots: string[] = [];

  const sharedBrowser = async () => {
    if (browser === null) browser = await pageMeasure.launchIsolatedBrowser();
    return browser;
  };

  const serveFiles = async (
    files: Record<string, string>,
  ): Promise<{ server: Awaited<ReturnType<typeof serveStatic>>; root: string }> => {
    const root = mkdtempSync(join(tmpdir(), "capture-settle-"));
    roots.push(root);
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(join(root, name), content);
    }
    const server = await serveStatic(root, null);
    servers.push(server);
    return { server, root };
  };

  afterAll(async () => {
    for (const server of servers) await server.close();
    if (browser !== null) await pageMeasure.closeBrowser(browser);
    for (const root of roots) rmSync(root, { recursive: true, force: true });
  });

  const MENU_PAGE = (menuCss: string): string =>
    [
      "<!doctype html><html><head><style>",
      "body { margin: 0; font-family: sans-serif; }",
      "header.site-header { padding: 0.5rem 1rem; }",
      "details.site-menu > summary { list-style: none; cursor: pointer; min-height: 2.75rem; display: inline-flex; align-items: center; }",
      "details.site-menu > summary::-webkit-details-marker { display: none; }",
      "details.site-menu > nav { position: fixed; left: 0; top: 60px; right: 0; padding: 1rem; background: #fff; }",
      "details.site-menu nav ul { list-style: none; margin: 0; padding: 0; display: block; }",
      menuCss,
      "</style></head><body>",
      '<header class="site-header"><a href="/">Brand</a>',
      '<details class="site-menu"><summary>Menu</summary>',
      '<nav><ul><li><a href="/a">A</a></li><li><a href="/b">B</a></li><li><a href="/c">C</a></li></ul></nav>',
      "</details></header>",
      "<main><p>Body</p></main></body></html>",
    ].join("\n");

  // Criterion 1: a details.site-menu panel fading in from opacity 0 over
  // 220 ms lands in the PNG at its settled colour; the measured menu_open
  // fields equal the same page with no animation; a static opacity: 0.5
  // panel with no animation keeps its blend. The panel sits at a pinned
  // fixed rect (y 60..~120, x 0..390 at 390px width) so the pixel read at
  // (100, 100) hits it deterministically.
  test("criterion 1: a fading menu panel captures at its settled colour and measures like the static page", async () => {
    const b = await sharedBrowser();
    const { server, root } = await serveFiles({
      "fade.html": MENU_PAGE(
        "details.site-menu[open] > nav { animation: c1fade 220ms linear; background: rgb(32,64,128); } " +
          "@keyframes c1fade { from { opacity: 0; } to { opacity: 1; } }",
      ),
      "still.html": MENU_PAGE(
        "details.site-menu > nav { background: rgb(32,64,128); }",
      ),
      "static-half.html": MENU_PAGE(
        "details.site-menu > nav { background: rgb(32,64,128); opacity: 0.5; }",
      ),
    });
    const url = (page: string): string => `${server.origin}/${page}`;

    const fade = await pageMeasure.captureMenuOpen(b, url("fade.html"), 390, 844, join(root, "fade.png"));
    expect(fade.open).toBe(true);
    // A mid-fade blend differs from the settled navy; at 220 ms the click →
    // screenshot gap (~50-150 ms over session ops) lands inside the fade.
    expect(near(await pixelAt(join(root, "fade.png"), 100, 100), SETTLE_NAVY)).toBe(true);

    const still = await pageMeasure.captureMenuOpen(b, url("still.html"), 390, 844, join(root, "still.png"));
    expect(near(await pixelAt(join(root, "still.png"), 100, 100), SETTLE_NAVY)).toBe(true);
    expect(fade).toEqual(still);

    const half = await pageMeasure.captureMenuOpen(b, url("static-half.html"), 390, 844, join(root, "half.png"));
    expect(half.open).toBe(true);
    const halfPixel = await pixelAt(join(root, "half.png"), 100, 100);
    expect(Math.abs(halfPixel.r - 144)).toBeLessThanOrEqual(30);
    expect(Math.abs(halfPixel.g - 160)).toBeLessThanOrEqual(30);
    expect(Math.abs(halfPixel.b - 192)).toBeLessThanOrEqual(30);
  }, 240000);

  // Criterion 2: one capturePage PNG — a transition with a 300 ms delay and
  // a ::before animation show end colour; a paused animation shows paused
  // colour; a scroll-driven animation shows scroll-0 colour; an infinite
  // animation shows start colour; a playbackRate-0 animation keeps its
  // colour and the capture completes. Six fixed swatches at known coords.
  test("criterion 2: settle finishes only running finite document-timeline animations", async () => {
    const b = await sharedBrowser();
    const { server, root } = await serveFiles({
      "index.html": [
        "<!doctype html><html><head><style>",
        "body { margin: 0; font-family: sans-serif; }",
        ".swatch { position: fixed; width: 120px; height: 40px; }",
        "#c2-delay { left: 0; top: 0; background: rgb(255,0,0); transition: background-color 2000ms linear 300ms; }",
        "#c2-delay.go { background: rgb(0,200,0); }",
        "#c2-before { left: 0; top: 60px; }",
        "#c2-before::before { content: \"\"; position: absolute; inset: 0; background: rgb(0,200,0); animation: c2spin 2000ms linear; }",
        "@keyframes c2spin { from { background: rgb(0,0,255); } }",
        "#c2-paused { left: 0; top: 120px; background: rgb(255,0,0); animation: c2pause 2000ms linear -1000ms paused; }",
        "@keyframes c2pause { 0% { background: rgb(255,0,0); } 50% { background: rgb(0,0,255); } 100% { background: rgb(0,200,0); } }",
        "#c2-scroll { left: 0; top: 180px; background: rgb(255,0,0); animation: c2scroll linear; animation-timeline: scroll(); }",
        "@keyframes c2scroll { to { background: rgb(0,200,0); } }",
        "#c2-inf { left: 0; top: 240px; background: rgb(255,0,0); animation: c2inf 1000s linear infinite; }",
        "@keyframes c2inf { to { background: rgb(0,200,0); } }",
        "#c2-rate { left: 0; top: 300px; background: rgb(255,0,0); }",
        ".tall { height: 3000px; }",
        "</style></head><body>",
        '<div id="c2-delay" class="swatch"></div>',
        '<div id="c2-before" class="swatch"></div>',
        '<div id="c2-paused" class="swatch"></div>',
        '<div id="c2-scroll" class="swatch"></div>',
        '<div id="c2-inf" class="swatch"></div>',
        '<div id="c2-rate" class="swatch"></div>',
        '<div class="tall"></div>',
        "<script>",
        // The class must land after the first style computation or the
        // element is born at its end style and no transition runs.
        'window.addEventListener("load", function () { document.getElementById("c2-delay").classList.add("go"); });',
        'var rateAnim = document.getElementById("c2-rate").animate([{ backgroundColor: "rgb(255,0,0)" }, { backgroundColor: "rgb(0,0,255)" }], { duration: 60000, fill: "both" });',
        'rateAnim.playbackRate = 0;',
        "</script>",
        "</body></html>",
      ].join("\n"),
    });
    const png = join(root, "c2.png");
    await pageMeasure.capturePage(b, `${server.origin}/index.html`, 390, png);
    const cases: Array<[string, number, [number, number, number]]> = [
      ["delayed transition", 20, [0, 200, 0]],
      ["::before animation", 80, [0, 200, 0]],
      ["paused animation", 140, [0, 0, 255]],
      ["scroll-driven animation", 200, [255, 0, 0]],
      ["infinite animation", 260, [255, 0, 0]],
      ["playbackRate-0 animation", 320, [255, 0, 0]],
    ];
    for (const [name, y, expected] of cases) {
      expect(near(await pixelAt(png, 60, y), expected), name).toBe(true);
    }
  }, 240000);

  // Criterion 3: the same animated page at end state across every capture
  // op. fadein proves capturePage, a link sliding in proves measureHeaderFit
  // overflow, the brand sliding out of the clipped header proves
  // measurePhoneHeader brand_clipped, the hero strip proves captureScrolled
  // PNG, the translated target proves captureAnchor target_visible, and the
  // open nav-group panel shrinking to fit proves captureNavGroupsOpen.
  const C3_PAGE = [
    "<!doctype html><html><head><style>",
    "body { margin: 0; font-family: sans-serif; }",
    "header.site-header { position: sticky; top: 0; overflow: hidden; background: #fff; padding: 0.5rem 1rem; }",
    "nav.site-nav > ul { list-style: none; margin: 0; padding: 0; display: flex; gap: 1rem; }",
    "nav.site-nav li { position: relative; }",
    "nav.site-nav li.last { margin-left: auto; }",
    "nav.site-nav li.last a { display: inline-block; animation: c3slide 1500ms linear; }",
    "@keyframes c3slide { from { transform: translateX(400px); } to { transform: translateX(0); } }",
    "header.site-header > a.brand { display: inline-block; animation: c3brand 1500ms linear; }",
    "@keyframes c3brand { from { transform: translateX(-300px); } to { transform: translateX(0); } }",
    "details.site-nav-group > summary { cursor: pointer; }",
    "details.site-nav-group[open] > ul { position: absolute; left: 0; top: 100%; width: 220px; background: #fff; border: 1px solid #ccc; margin: 0; padding: 0.5rem; list-style: none; animation: c3panel 1500ms linear; }",
    "@keyframes c3panel { from { transform: translateY(-2000px); } to { transform: translateY(0); } }",
    "#fadein { position: fixed; left: 0; top: 400px; width: 200px; height: 80px; background: rgb(32,64,128); animation: c3fade 1500ms linear; }",
    "@keyframes c3fade { from { opacity: 0; } to { opacity: 1; } }",
    "#hero { position: absolute; left: 0; top: 1500px; width: 200px; height: 60px; background: rgb(32,64,128); animation: c3fade 1500ms linear; }",
    "h2#tgt { animation: c3up 1500ms linear; }",
    "@keyframes c3up { from { transform: translateY(3000px); } to { transform: translateY(0); } }",
    ".tall { height: 1400px; }",
    "</style></head><body>",
    '<header class="site-header"><a class="brand" href="/">Brand</a>',
    '<nav class="site-nav"><ul>',
    '<li><a href="/a">A</a></li><li><a href="/b">B</a></li>',
    '<li><details class="site-nav-group"><summary>Group</summary><ul>',
    '<li><a href="/g1">One</a></li><li><a href="/g2">Two</a></li></ul></details></li>',
    '<li class="last"><a href="/c">C</a></li>',
    "</ul></nav></header>",
    '<main><div class="tall"></div><div id="hero"></div><div class="tall"></div><h2 id="tgt">Target</h2></main>',
    '<div id="fadein"></div>',
    "</body></html>",
  ].join("\n");

  test("criterion 3: every capture op reads the animated page at its end state", async () => {
    const b = await sharedBrowser();
    const { server, root } = await serveFiles({ "index.html": C3_PAGE });
    const url = `${server.origin}/index.html`;

    await pageMeasure.capturePage(b, url, 390, join(root, "page.png"));
    expect(near(await pixelAt(join(root, "page.png"), 100, 440), SETTLE_NAVY)).toBe(true);

    const fit = await pageMeasure.measureHeaderFit(b, url, 1440, 800, null);
    expect(fit.overflow_px).toBe(0);

    const phone = await pageMeasure.measurePhoneHeader(b, url, 390, 800, null);
    expect(phone.brand_clipped).toBe(false);

    const scrolled = await pageMeasure.captureScrolled(b, url, 1440, 800, join(root, "scrolled.png"));
    expect(scrolled.scroll_y).toBe(1200);
    expect(near(await pixelAt(join(root, "scrolled.png"), 80, 330), SETTLE_NAVY)).toBe(true);

    const anchor = await pageMeasure.captureAnchor(b, url, "tgt", 1440, 800, null);
    expect(anchor.target_visible).toBe(true);

    const groups = await pageMeasure.captureNavGroupsOpen(b, url, 1440, 800, null);
    expect(groups.groups).toBe(1);
    expect(groups.overflow_px).toBe(0);
    expect(groups.hidden_links).toBe(0);
  }, 240000);

  // Criterion 4: measureOnce lists the page's animations in motion_observed
  // and reduced_motion_visibility.newly_hidden names the element a
  // reduced-motion keyframe hides. The gohide keyframe flips visibility at
  // 50% of 2000 ms, so a hidden-element read before ~1000 ms sees it
  // visible; only the settle brings the read to the hidden end state.
  test("criterion 4: motion_observed keeps natural motion and newly_hidden names the reduced-motion-hidden element", async () => {
    const b = await sharedBrowser();
    const { server } = await serveFiles({
      "index.html": [
        "<!doctype html><html><head><style>",
        "body { margin: 0; }",
        "#spinner { width: 50px; height: 50px; background: rgb(32,64,128); animation: c4spin 4000ms linear infinite; }",
        "@keyframes c4spin { to { transform: rotate(360deg); } }",
        "@media (prefers-reduced-motion: reduce) {",
        "  #rm { animation: c4gohide 2000ms linear forwards; }",
        "}",
        "@keyframes c4gohide { 0% { visibility: visible; } 50% { visibility: hidden; } 100% { visibility: hidden; } }",
        "</style></head><body>",
        '<div id="spinner"></div><div id="rm">Hidden under reduced motion</div>',
        "</body></html>",
      ].join("\n"),
    });
    const measured = await pageMeasure.measurePage(b, server.origin + "/index.html", 1440);
    expect(measured.motion_observed).toContain("animation:c4spin");
    const reduced = measured.reduced_motion_visibility as {
      hidden_count: number;
      newly_hidden: string[];
    };
    expect(reduced.newly_hidden).toContain("div#rm");
  }, 240000);

  // Criterion 5: a fixture script adds a web font after load through
  // document.fonts.add + FontFace.load(); the in-test server holds the font
  // response until the test sees the request pending, so the capture can
  // only measure the loaded font by waiting on document.fonts.ready. Proof:
  // the PNG text strip's right edge on the held run equals the same strip on
  // an instant run — both render the loaded font — while a fallback render
  // (monospace vs Inter at 24px) differs by far more than the 4px band.
  test("criterion 5: capture waits for a web font added after load", async () => {
    const b = await sharedBrowser();
    const root = mkdtempSync(join(tmpdir(), "capture-settle-font-"));
    roots.push(root);
    const require2 = createRequire(import.meta.url);
    const fontBytes = readFileSync(
      require2.resolve("@fontsource/inter/files/inter-latin-400-normal.woff2"),
    );
    const page = [
      "<!doctype html><html><head><style>",
      "body { margin: 0; }",
      "span.strip { font: 24px 'SettleFont', monospace; background: rgb(32,64,128); color: #fff; }",
      "</style></head><body>",
      '<span class="strip">Settle width probe sample text for measurement</span>',
      "<script>window.addEventListener('load', function () {",
      "  var f = new FontFace('SettleFont', 'url(/font.woff2)', { display: 'swap' });",
      "  document.fonts.add(f);",
      "  f.load().then(function () {}).catch(function () {});",
      "});</script>",
      "</body></html>",
    ].join("\n");

    const makeServer = (hold: boolean) => {
      const pending: Array<() => void> = [];
      const requests: string[] = [];
      const srv = createServer((req, res) => {
        const path = (req.url ?? "").split("?")[0];
        requests.push(path);
        if (path === "/font.woff2") {
          const answer = (): void => {
            // The browser aborts a still-held request when its tab closes
            // (the no-settle path); writing to that dead socket is an error,
            // so the release checks the response is still writable.
            if (res.destroyed || res.writableEnded) return;
            res.writeHead(200, { "content-type": "font/woff2", "content-length": fontBytes.length });
            res.end(fontBytes);
          };
          if (hold) pending.push(answer);
          else answer();
          return;
        }
        if (path === "/" || path === "/index.html") {
          res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
          res.end(page);
          return;
        }
        res.writeHead(404);
        res.end("not found");
      });
      return new Promise<{ origin: string; requests: string[]; release: () => void; close: () => Promise<void> }>((res2, rej) => {
        srv.once("error", rej);
        srv.listen(0, "127.0.0.1", () => {
          const addr = srv.address();
          res2({
            origin: "http://127.0.0.1:" + (typeof addr === "object" && addr !== null ? addr.port : 0),
            requests,
            release: () => {
              for (const p of pending) p();
            },
            close: () => new Promise((d) => srv.close(() => d())),
          });
        });
      });
    };

    const held = await makeServer(true);
    const instant = await makeServer(false);
    try {
      const capture = pageMeasure.capturePage(b, held.origin + "/", 390, join(root, "held.png"));
      const deadline = Date.now() + 30000;
      while (!held.requests.includes("/font.woff2") && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 25));
      }
      // The font request is in flight and held: let the capture block on it
      // (or pass it when no font wait exists), then release so the run ends.
      await new Promise((r) => setTimeout(r, 1500));
      held.release();
      await capture;
      await pageMeasure.capturePage(b, instant.origin + "/", 390, join(root, "instant.png"));

      // The strip's right edge: last column carrying the strip background in
      // rows 5..35. Both runs rasterize identically, so a loaded-vs-fallback
      // difference shows as an edge shift far above rasterization noise.
      const edge = async (png: string): Promise<number> => {
        const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
        let best = -1;
        for (let y = 5; y <= 35; y += 1) {
          for (let x = info.width - 1; x >= 0; x -= 1) {
            const i = (y * info.width + x) * info.channels;
            if (Math.abs(data[i] - 32) <= 10 && Math.abs(data[i + 1] - 64) <= 10 && Math.abs(data[i + 2] - 128) <= 10) {
              if (x > best) best = x;
              break;
            }
          }
        }
        return best;
      };
      const heldEdge = await edge(join(root, "held.png"));
      const instantEdge = await edge(join(root, "instant.png"));
      expect(instantEdge).toBeGreaterThan(50);
      expect(Math.abs(heldEdge - instantEdge)).toBeLessThanOrEqual(4);
    } finally {
      held.release();
      await held.close();
      await instant.close();
    }
  }, 240000);
});

// label-lines: header_fit.label_lines lists each measured control whose
// label takes more than one line, in the desktop shape (measureHeaderFit) and
// the phone shape (measurePhoneHeader). Synthetic package-like chrome served
// through serveStatic; labels are synthetic (N6 not consumed).
describe("label-lines header measure", () => {
  let browser: Awaited<ReturnType<typeof pageMeasure.launchIsolatedBrowser>> | null = null;
  let server: Awaited<ReturnType<typeof serveStatic>> | null = null;
  let root = "";

  const LOGO = '<img class="site-logo" src="/logo.svg" width="96" height="24" alt="">';
  const ICON = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect width="20" height="20"/></svg>';
  const page = (css: string, header: string, body = ""): string =>
    [
      '<!doctype html><html lang="en"><head><style>',
      "body { margin: 0; font-family: sans-serif; font-size: 16px; }",
      ".site-header { padding: 0.5rem 1rem; background: #fff; }",
      ".site-header > .container { display: flex; align-items: center; gap: 1rem; }",
      ".site-nav ul { list-style: none; margin: 0; padding: 0; display: flex; gap: 1rem; }",
      ".site-nav a, .cta, .site-nav summary { display: inline-block; }",
      ".site-menu > summary { list-style: none; cursor: pointer; }",
      ".site-menu > summary::-webkit-details-marker { display: none; }",
      ".site-menu > nav { position: fixed; top: 3rem; left: 0; width: 4rem; background: #fff; }",
      ".site-nav-group > ul { position: absolute; width: 4rem; }",
      ".sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: normal !important; }",
      css,
      "</style></head><body>",
      header,
      body,
      "</body></html>",
    ].join("\n");
  const header = (inner: string): string =>
    '<header class="site-header"><div class="container">' + inner + "</div></header>";

  // Inline bar plus CTA that wrap between words at 1024 and fit at 1440;
  // the second label sits inside a nested span.
  const BAR =
    '<a href="/">' + LOGO + "</a>" +
    '<nav class="site-nav" aria-label="Site"><ul>' +
    '<li><a href="/drains">Emergency Drain Repairs</a></li>' +
    '<li><a href="/heaters"><span>Water Heater Installs</span></a></li>' +
    '<li><a href="/area">Service Area Map</a></li>' +
    "</ul></nav>" +
    '<a class="cta" href="#contact">Book a Same Day Visit</a>';
  const BAR_CSS = "@media (max-width: 1100px) { .site-nav a, .cta { max-width: 6rem; } }";
  const BAR_LABELS = ["Emergency Drain Repairs", "Water Heater Installs", "Service Area Map", "Book a Same Day Visit"];

  const setup = async (): Promise<{
    b: Awaited<ReturnType<typeof pageMeasure.launchIsolatedBrowser>>;
    url: (name: string) => string;
  }> => {
    if (browser === null) {
      root = mkdtempSync(join(tmpdir(), "pm-label-lines-"));
      browser = await pageMeasure.launchIsolatedBrowser();
      server = await serveStatic(root, null);
      writeFileSync(
        join(root, "logo.svg"),
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 24"><rect width="96" height="24"/></svg>',
      );
      const write = (name: string, html: string): void => writeFileSync(join(root, name), html);
      write("bar.html", page(BAR_CSS, header(BAR)));
      // Phone: wordmark brand, closed menu whose panel links would wrap if
      // measured, a one-line toggle and a CTA that wraps (or stays short).
      const phone = (cta: string): string =>
        page(
          ".cta { max-width: 6rem; } .site-menu > nav a { display: inline-block; width: 3rem; }",
          header(
            '<a href="/">Mesa Verde Plumbing Company</a>' +
              '<details class="site-menu"><summary><span class="menu-label">Menu</span></summary>' +
              '<nav><ul><li><a href="/drains">Emergency Drain Repairs</a></li><li><a href="/area">Service Area Map</a></li></ul></nav></details>' +
              cta,
          ),
        );
      write("phone-wrap.html", phone('<a class="cta" href="tel:5550100">Call for a Free Quote Today</a>'));
      write("phone-short.html", phone('<a class="cta" href="tel:5550100">Call</a>'));
      // Brand rule: logo-linked mark, text wordmark to /, a Home list item
      // to /, a #contact CTA, an external-root CTA and a closed nav-group
      // whose panel links would wrap; every label narrow enough to wrap.
      write(
        "brand-mix.html",
        page(
          ".site-header a, .site-nav summary { display: inline-block; max-width: 5rem; } .site-nav-group > ul a { width: 3rem; }",
          header(
            '<a href="/">' + LOGO + "</a>" +
              '<a href="/">Mesa Verde Plumbing Company</a>' +
              '<nav class="site-nav" aria-label="Site"><ul>' +
              '<li><a href="/">Home Sweet Home</a></li>' +
              '<li><details class="site-nav-group"><summary>Help</summary><ul>' +
              '<li><a href="/drains">Emergency Drain Repairs</a></li><li><a href="/area">Service Area Map</a></li>' +
              "</ul></details></li>" +
              "</ul></nav>" +
              '<a class="cta" href="#contact">Book a Same Day Visit</a>' +
              '<a class="cta" href="https://partner.example/">Visit Our Partner Site</a>',
          ),
        ),
      );
      // A logo-linked brand whose own text wraps.
      write(
        "brand-logo.html",
        page(
          ".brand { display: inline-block; max-width: 5rem; }",
          header('<a class="brand" href="/">' + LOGO + "Mesa Verde Plumbing Company</a>"),
        ),
      );
      // Desktop inline nav rendered inside details.site-menu ul.
      write(
        "menu-inline.html",
        FIXTURE_HTML.replace(
          '<li><a href="/a">A</a></li><li><a href="/b">B</a></li><li><a href="/c">C</a></li>',
          '<li><a href="/a">Emergency Drain Repairs</a></li><li><a href="/b">Service Area Map</a></li>',
        ).replace(
          "</style>",
          ".site-header nav a { display: inline-block; max-width: 5rem; white-space: normal; } </style>",
        ),
      );
      // No chrome root and no visible list: a wrapping link outside both.
      write(
        "no-root.html",
        page(
          ".plain a { display: inline-block; max-width: 5rem; }",
          '<div class="plain"><a href="/about">About Our Family Business</a></div>',
        ),
      );
      // Tolerance fixtures: icon-only controls, <br>, soft-hyphen split CTA
      // outside the lists, one-line labels with a tall inline icon and mixed
      // font sizes.
      write(
        "shapes.html",
        page(
          ".site-header a, .site-header button { white-space: nowrap; } .hy { display: inline-block; width: 3.2rem; white-space: normal !important; hyphens: manual; }",
          header(
            '<a href="/">' + LOGO + "</a>" +
              '<button type="button" aria-label="Search">' + ICON + "</button>" +
              '<a href="/cart">' + ICON + '<span class="sr-only">Shopping cart contents</span></a>' +
              '<a href="/drain-cleaning">Drain<br>Cleaning</a>' +
              '<a class="hy" href="#quote">Water&shy;proofing</a>' +
              '<a href="/call"><svg width="36" height="36" style="vertical-align: middle" aria-hidden="true"><rect width="36" height="36"/></svg> Call Now</a>' +
              '<a href="/print"><span style="font-size: 28px">Big</span> <small style="font-size: 11px">small print</small></a>',
          ),
        ),
      );
      // broken_labels: a mid-word split inside a nested span in a list item.
      write(
        "nested-broken.html",
        page(
          ".site-nav a { max-width: 3.5ch; overflow-wrap: anywhere; }",
          header('<nav class="site-nav" aria-label="Site"><ul><li><a href="/a"><span>Antidisestablishment</span></a></li></ul></nav>'),
        ),
      );
      // word-split-judged: the count covers the brand and every shown
      // control at phone widths, never a hidden menu panel link, a
      // between-word wrap or a logo-only brand.
      write(
        "phone-brand-broken.html",
        page(
          ".brand { display: inline-block; max-width: 4.5rem; overflow-wrap: anywhere; }",
          header(
            '<a class="brand" href="/">Antidisestablishment Plumbing</a>' +
              '<details class="site-menu"><summary><span class="menu-label">Menu</span></summary>' +
              '<nav><ul><li><a href="/drains">Emergency Drain Repairs</a></li></ul></nav></details>',
          ),
        ),
      );
      // word-split-judged check.repair F1: a package author can put a
      // break opportunity inside a word with <wbr>; each text-node fragment
      // then measures as its own one-line word. Circulatio is 10 monospace
      // characters, so width: 10.5ch breaks the word at the <wbr> alone —
      // no overflow, no clip, and the brand wraps nowhere else.
      write(
        "phone-brand-wbr.html",
        page(
          ".brand { display: inline-block; width: 10.5ch; font-family: monospace; overflow-wrap: normal; }",
          header(
            '<a class="brand" href="/">Circulatio<wbr>n Notes</a>' +
              '<details class="site-menu"><summary><span class="menu-label">Menu</span></summary>' +
              '<nav><ul><li><a href="/drains">Drain Repairs</a></li></ul></nav></details>',
          ),
        ),
      );
      write(
        "control-wbr.html",
        page(
          ".site-nav a { display: inline-block; width: 10.5ch; font-family: monospace; overflow-wrap: normal; }",
          header('<nav class="site-nav" aria-label="Site"><ul><li><a href="/a">Circulatio<wbr>n Notes</a></li></ul></nav>'),
        ),
      );
      write(
        "phone-toggle-broken.html",
        page(
          ".menu-label { display: inline-block; max-width: 3.2rem; overflow-wrap: anywhere; }",
          header(
            '<a class="brand" href="/">Mesa Plumbing</a>' +
              '<details class="site-menu"><summary><span class="menu-label">Antidisestablishment</span></summary>' +
              '<nav><ul><li><a href="/drains">Emergency Drain Repairs</a></li></ul></nav></details>',
          ),
        ),
      );
      write(
        "phone-panel-broken.html",
        page(
          ".site-menu nav a { display: inline-block; max-width: 2.5rem; overflow-wrap: anywhere; }",
          header(
            '<a class="brand" href="/">Mesa Plumbing</a>' +
              '<details class="site-menu"><summary><span class="menu-label">Menu</span></summary>' +
              '<nav><ul><li><a href="/drains">Antidisestablishment</a></li></ul></nav></details>',
          ),
        ),
      );
      write(
        "phone-brand-wrap.html",
        page(
          ".brand { display: inline-block; max-width: 5rem; }",
          header(
            '<a class="brand" href="/">Mesa Verde Plumbing Company</a>' +
              '<details class="site-menu"><summary><span class="menu-label">Menu</span></summary>' +
              '<nav><ul><li><a href="/drains">Drain Repairs</a></li></ul></nav></details>',
          ),
        ),
      );
      write(
        "phone-logo-only.html",
        page(
          "",
          header(
            '<a href="/">' + LOGO + "</a>" +
              '<details class="site-menu"><summary><span class="menu-label">Menu</span></summary>' +
              '<nav><ul><li><a href="/drains">Drain Repairs</a></li></ul></nav></details>',
          ),
        ),
      );
      // Package chrome: a bare header owning the site menu, the brand a text
      // node outside the menu — the package brand rule the phone measure
      // applies on renderer-owned chrome.
      write(
        "pkg-brand-broken.html",
        page(
          ".brand-wordmark { display: inline-block; max-width: 4rem; overflow-wrap: anywhere; } .pkg-head { padding: 0.5rem 1rem; background: #fff; display: flex; align-items: center; gap: 1rem; } .site-menu { margin-left: auto; }",
          '<header class="pkg-head"><img class="site-logo" src="/logo.svg" width="40" height="40" alt="">' +
            '<span class="brand-wordmark">Antidisestablishment</span>' +
            '<details class="site-menu"><summary><span class="menu-label">Menu</span></summary>' +
            '<nav><ul><li><a href="/drains">Drain Repairs</a></li></ul></nav></details></header>',
        ),
      );
      // word-split-judged check.fix round 2 F4: a package author writes the
      // wordmark as two spans with a literal space between them. The space
      // must stay a word boundary — the wrap at it is the between-word case
      // the rule allows. 12 monospace characters fit Circulation and force
      // the wrap before Notes.
      write(
        "pkg-brand-inline-space.html",
        page(
          ".brand-wordmark { display: inline-block; width: 12ch; font-family: monospace; overflow-wrap: normal; } .pkg-head { padding: 0.5rem 1rem; background: #fff; display: flex; align-items: center; gap: 1rem; } .site-menu { margin-left: auto; }",
          '<header class="pkg-head"><img class="site-logo" src="/logo.svg" width="40" height="40" alt="">' +
            '<span class="brand-wordmark"><span>Circulation</span> <span>Notes</span></span>' +
            '<details class="site-menu"><summary><span class="menu-label">Menu</span></summary>' +
            '<nav><ul><li><a href="/drains">Drain Repairs</a></li></ul></nav></details></header>',
        ),
      );
    }
    return {
      b: browser,
      url: (name: string) => `${(server as Awaited<ReturnType<typeof serveStatic>>).origin}/${name}`,
    };
  };

  afterAll(async () => {
    if (server !== null) await server.close();
    if (browser !== null) await pageMeasure.closeBrowser(browser);
    if (root !== "") rmSync(root, { recursive: true, force: true });
  });

  const texts = (list: { text: string; lines: number }[]): string[] => list.map((entry) => entry.text).sort();

  test("criterion 1, 5: wrapped inline labels and CTA at 1024 are listed once each, none at 1440", async () => {
    const { b, url } = await setup();
    const narrow = await pageMeasure.measureHeaderFit(b, url("bar.html"), 1024, 800, null);
    expect(texts(narrow.label_lines)).toEqual([...BAR_LABELS].sort());
    for (const entry of narrow.label_lines) expect(entry.lines).toBeGreaterThan(1);
    // Between-word wraps never raise broken_labels.
    expect(narrow.broken_labels).toBe(0);
    const wide = await pageMeasure.measureHeaderFit(b, url("bar.html"), 1440, 800, null);
    expect(wide.label_lines).toEqual([]);
  }, 240000);

  test("criterion 2, 3: phone CTA listed when it wraps; toggle, wordmark and closed panel links never", async () => {
    const { b, url } = await setup();
    for (const width of [360, 390]) {
      const wrapped = await pageMeasure.measurePhoneHeader(b, url("phone-wrap.html"), width, 800, null);
      expect(texts(wrapped.label_lines)).toEqual(["Call for a Free Quote Today"]);
      expect(wrapped.label_lines[0].lines).toBeGreaterThan(1);
      const short = await pageMeasure.measurePhoneHeader(b, url("phone-short.html"), width, 800, null);
      expect(short.label_lines).toEqual([]);
    }
  }, 240000);

  test("criterion 3: brand never listed; #contact, external-root and Home item listed; closed group panels and rootless pages not", async () => {
    const { b, url } = await setup();
    const mix = await pageMeasure.measureHeaderFit(b, url("brand-mix.html"), 1440, 800, null);
    expect(texts(mix.label_lines)).toEqual(["Book a Same Day Visit", "Home Sweet Home", "Visit Our Partner Site"]);
    const logo = await pageMeasure.measureHeaderFit(b, url("brand-logo.html"), 1440, 800, null);
    expect(logo.label_lines).toEqual([]);
    const menuInline = await pageMeasure.measureHeaderFit(b, url("menu-inline.html"), 1440, 800, null);
    expect(menuInline.form).toBe("inline");
    expect(texts(menuInline.label_lines)).toEqual(["Emergency Drain Repairs", "Service Area Map"]);
    const noRootFit = await pageMeasure.measureHeaderFit(b, url("no-root.html"), 1440, 800, null);
    expect(noRootFit.label_lines).toEqual([]);
    const noRootPhone = await pageMeasure.measurePhoneHeader(b, url("no-root.html"), 390, 800, null);
    expect(noRootPhone.label_lines).toEqual([]);
  }, 240000);

  test("criterion 4, 5: icon-only skipped, <br> and hyphen counted, one-line icon and mixed sizes skipped", async () => {
    const { b, url } = await setup();
    const fit = await pageMeasure.measureHeaderFit(b, url("shapes.html"), 1440, 800, null);
    expect(fit.label_lines).toEqual([
      { text: "Drain Cleaning", lines: 2 },
      { text: "Waterproofing", lines: 2 },
    ]);
    // word-split-judged: the hyphen-split CTA is a shown chrome control, so
    // the soft-hyphen split counts at every width even outside the lists.
    expect(fit.broken_labels).toBe(1);
  }, 240000);

  test("criterion 5: broken_labels counts a mid-word split inside a nested span", async () => {
    const { b, url } = await setup();
    const fit = await pageMeasure.measureHeaderFit(b, url("nested-broken.html"), 1440, 800, null);
    expect(fit.broken_labels).toBe(1);
  }, 240000);

  // word-split-judged criterion 3: one helper counts a mid-word split in the
  // brand or a shown control at phone widths; a between-word wrap, a link
  // inside the closed menu and a logo-only brand never count; the package
  // brand rule counts the header text outside the menu.
  test("word-split-judged: a mid-word brand split counts at 360 and 390 with no overflow and no clip", async () => {
    const { b, url } = await setup();
    for (const width of [360, 390]) {
      const measured = await pageMeasure.measurePhoneHeader(b, url("phone-brand-broken.html"), width, 800, null);
      expect(measured.broken_labels).toBe(1);
      expect(measured.brand_clipped).toBe(false);
      expect(measured.overflow_x_px).toBe(0);
    }
  }, 240000);

  test("word-split-judged: a mid-word split in the closed menu's toggle label counts at 360 and 390", async () => {
    const { b, url } = await setup();
    for (const width of [360, 390]) {
      const measured = await pageMeasure.measurePhoneHeader(b, url("phone-toggle-broken.html"), width, 800, null);
      expect(measured.broken_labels).toBe(1);
    }
  }, 240000);

  test("word-split-judged: a split inside the closed menu, a between-word wrap and a logo-only brand never count", async () => {
    const { b, url } = await setup();
    for (const width of [360, 390]) {
      const panel = await pageMeasure.measurePhoneHeader(b, url("phone-panel-broken.html"), width, 800, null);
      expect(panel.broken_labels).toBe(0);
      const wrap = await pageMeasure.measurePhoneHeader(b, url("phone-brand-wrap.html"), width, 800, null);
      expect(wrap.broken_labels).toBe(0);
      const logo = await pageMeasure.measurePhoneHeader(b, url("phone-logo-only.html"), width, 800, null);
      expect(logo.broken_labels).toBe(0);
    }
  }, 240000);

  test("word-split-judged check.repair F1: a brand word split at a <wbr> counts at 360 and 390", async () => {
    const { b, url } = await setup();
    for (const width of [360, 390]) {
      const measured = await pageMeasure.measurePhoneHeader(b, url("phone-brand-wbr.html"), width, 800, null);
      expect(measured.broken_labels).toBe(1);
      expect(measured.brand_clipped).toBe(false);
      expect(measured.overflow_x_px).toBe(0);
    }
  }, 240000);

  test("word-split-judged check.repair F1: a shown control split at a <wbr> counts on the desktop measure", async () => {
    const { b, url } = await setup();
    const fit = await pageMeasure.measureHeaderFit(b, url("control-wbr.html"), 1440, 800, null);
    expect(fit.broken_labels).toBe(1);
  }, 240000);

  test("word-split-judged check.fix F4: a literal space between spans stays a word boundary in the package brand", async () => {
    const { b, url } = await setup();
    const phone = await pageMeasure.measurePhoneHeader(b, url("pkg-brand-inline-space.html"), 360, 800, null);
    expect(phone.broken_labels).toBe(0);
    const desktop = await pageMeasure.measureHeaderFit(b, url("pkg-brand-inline-space.html"), 1024, 800, null);
    expect(desktop.broken_labels).toBe(0);
  }, 240000);

  test("word-split-judged: the package brand counts a mid-word split in the header text outside the menu", async () => {
    const { b, url } = await setup();
    const phone = await pageMeasure.measurePhoneHeader(b, url("pkg-brand-broken.html"), 360, 800, null);
    expect(phone.broken_labels).toBe(1);
    const desktop = await pageMeasure.measureHeaderFit(b, url("pkg-brand-broken.html"), 1024, 800, null);
    expect(desktop.broken_labels).toBe(1);
  }, 240000);
});

// verify-load-flakes criteria 1-2: the capture loads the page at its capture
// viewport, so the srcset candidate for 360px is fetched once and is complete
// when the afterScreenshot evidence hook reads it; the lazy image sits beyond
// Chrome's lazy preload distance at 360x800 and is never requested. The test
// serves the committed storefront-capture dist itself (captureFinishedSite's
// serveStatic takes no delays) with gallery-640w.png held 2000 ms and every
// response sent Cache-Control: no-store, so no cached candidate can stand in
// for the delayed fetch.
describe("capturePage loads the page at the capture viewport", () => {
  const DIST = resolve(
    LIB_DIR,
    "..",
    "..",
    "test-verify",
    "kit",
    "fixtures",
    "storefront-capture",
    "dist",
  );
  const MIME: Record<string, string> = {
    ".html": "text/html; charset=utf-8",
    ".png": "image/png",
  };

  const serve = async (): Promise<{
    server: ReturnType<typeof createServer>;
    origin: string;
    requests: string[];
  }> => {
    const requests: string[] = [];
    const server = createServer((req, res) => {
      const pathname = new URL(req.url ?? "/", "http://x").pathname;
      requests.push(pathname);
      const file = resolve(DIST, "." + pathname + (pathname.endsWith("/") || pathname === "" ? "index.html" : pathname.endsWith(".html") || pathname.includes(".") ? "" : ".html"));
      const answer = async (): Promise<void> => {
        if (pathname === "/assets/gallery-640w.png") {
          await new Promise((r) => setTimeout(r, 2000));
        }
        if (!file.startsWith(DIST + "/") || !existsSync(file)) {
          res.writeHead(404).end();
          return;
        }
        res.writeHead(200, {
          "content-type": MIME[basename(file).slice(basename(file).lastIndexOf("."))] ?? "application/octet-stream",
          "cache-control": "no-store",
        }).end(readFileSync(file));
      };
      void answer();
    });
    return new Promise((resolvePromise, rejectPromise) => {
      server.once("error", rejectPromise);
      server.listen(0, "127.0.0.1", () => {
        const port = (server.address() as { port: number }).port;
        resolvePromise({ server, origin: "http://127.0.0.1:" + port, requests });
      });
    });
  };

  test("the 640w srcset candidate is fetched once and complete at the evidence hook; the lazy image is never requested", async () => {
    const { server, origin, requests } = await serve();
    const browser = await pageMeasure.launchIsolatedBrowser();
    try {
      const hook = async (_b: unknown, target: string): Promise<Record<string, unknown>> => ({
        delayed_capture_images: await pageMeasure.evalOnPage(
          browser,
          target,
          `JSON.stringify([...document.querySelectorAll('img')].map((img) => ({
            src: img.getAttribute('src'),
            current_src: img.currentSrc ? new URL(img.currentSrc).pathname : '',
            complete: img.complete,
            naturalWidth: img.naturalWidth,
          })))`,
        ).then(async (items) => {
          // Request-order mark: capturePage's own JavaScript-off reload
          // re-navigates after this hook and Chrome drops lazy loading with
          // scripting disabled, so the delayed-capture window ends here.
          await pageMeasure.evalOnPage(browser, target, `(async () => { await fetch('/_capture-hook-mark').catch(() => {}); return JSON.stringify('marked'); })()`);
          return items;
        }),
      });
      const measured = (await pageMeasure.capturePage(browser, origin + "/product", 360, null, {
        afterScreenshot: hook,
      })) as { delayed_capture_images?: { src: string; current_src: string; complete: boolean; naturalWidth: number }[] } & Record<string, unknown>;
      const items = measured.delayed_capture_images ?? [];
      const duringCapture = requests.slice(0, requests.indexOf("/_capture-hook-mark") + 1);
      console.log(JSON.stringify({ event: "delayed_capture", duringCapture, requests, items }));
      const gallery = items.find((i) => (i.src ?? "").includes("gallery-320w"));
      expect(gallery, "gallery image not recorded").toBeTruthy();
      expect(gallery!.current_src).toMatch(/gallery-640w\.png$/);
      expect(gallery!.complete).toBe(true);
      expect(gallery!.naturalWidth).toBeGreaterThan(0);
      expect(duringCapture.filter((p) => p === "/assets/gallery-320w.png")).toEqual([]);
      const lazy = items.find((i) => (i.src ?? "").includes("lazy-below"));
      expect(lazy, "lazy image not recorded").toBeTruthy();
      expect(lazy!.complete).toBe(false);
      expect(duringCapture.filter((p) => p === "/assets/lazy-below.png")).toEqual([]);
    } finally {
      await pageMeasure.closeBrowser(browser);
      server.close();
    }
  }, 120000);
});
