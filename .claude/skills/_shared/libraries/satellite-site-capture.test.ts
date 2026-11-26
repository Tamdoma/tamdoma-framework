import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as pageMeasure from "./page-measure.mjs";
import { serveStatic } from "./static-http.mjs";
import { captureSite } from "./satellite-site-capture";
import { sitePackageHash } from "./site-design";

const sha256 = (bytes: Buffer | string): string =>
  createHash("sha256").update(bytes).digest("hex");

// Minimal built-site layout the capture reads: sitemap, post-frontmatter
// page bodies for the longest-page pick, dist HTML, build record.
const writeFixtureSite = async (siteRoot: string): Promise<void> => {
  const dirs = ["03-ia", "04-content/pages", "07-build/dist/a", "07-build/dist/b"];
  for (const dir of dirs) await mkdir(join(siteRoot, dir), { recursive: true });
  await writeFile(
    join(siteRoot, "03-ia", "sitemap.json"),
    JSON.stringify({
      pages: [
        { url_path: "/", page_kind: "home", depth: 0 },
        { url_path: "/a", page_kind: "article", depth: 1 },
        { url_path: "/b", page_kind: "article", depth: 1 },
      ],
    }),
  );
  const md = (urlPath: string, body: string): string =>
    "---\nslug: " + (urlPath === "/" ? "home" : urlPath.slice(1)) +
    "\nkind: x\nurl_path: " + urlPath + "\ntitle: T\nmeta_description: M\n---\n" + body;
  await writeFile(join(siteRoot, "04-content/pages", "home.md"), md("/", "short"));
  await writeFile(join(siteRoot, "04-content/pages", "a.md"), md("/a", "short"));
  await writeFile(
    join(siteRoot, "04-content/pages", "b.md"),
    md("/b", "# " + "long ".repeat(200)),
  );
  const dist = join(siteRoot, "07-build", "dist");
  await writeFile(join(dist, "index.html"), "<html><body><h1>home</h1></body></html>");
  await writeFile(join(dist, "a", "index.html"), "<html><body><h1>a</h1></body></html>");
  await writeFile(
    join(dist, "b", "index.html"),
    '<html><body><h1>b</h1><h2 id="sec-1">S1</h2><h2 id="sec-2">S2</h2></body></html>',
  );
  await writeFile(join(siteRoot, "07-build", "build-record.json"), "{}");
};

interface ManifestCapture {
  width: number;
  height: number;
  state: string;
  png: string;
  measured_json: string;
  png_sha256: string;
}

interface ManifestPageEntry {
  url_path: string;
  page_kind: string;
  captures: ManifestCapture[];
}

const readManifest = async (
  siteRoot: string,
): Promise<{
  bytes: Buffer;
  pages: ManifestPageEntry[];
  measurement_hash?: string;
  site_package_hash?: string;
}> => {
  const bytes = await readFile(
    join(siteRoot, "08-review", "capture", "manifest.json"),
  );
  return {
    bytes,
    ...(JSON.parse(bytes.toString("utf8")) as {
      pages: ManifestPageEntry[];
      measurement_hash?: string;
      site_package_hash?: string;
    }),
  };
};

// package-chrome-measure: every capture manifest records the measurement
// identity so a measurement-source change invalidates captures. The hash is
// one sha256 over the LF-normalized bytes of the three measurement files,
// computed independently here.
test("manifest records the measurement_hash over the three measurement sources", async () => {
  const { fileURLToPath } = await import("node:url");
  const self = fileURLToPath(import.meta.url);
  const libDir = join(self, "..");
  const normalized = async (file: string): Promise<string> =>
    (await readFile(file, "utf8")).replace(/\r\n?/g, "\n");
  const expected = sha256(
    (await normalized(join(libDir, "page-measure.mjs"))) +
      (await normalized(join(libDir, "satellite-site-capture.ts"))) +
      (await normalized(
        join(
          libDir,
          "..",
          "..",
          "test-audit-satellite-network",
          "scripts",
          "prepare-rendered-review.ts",
        ),
      )),
  );
  const mod = (await import("./satellite-site-capture")) as {
    measurementIdentity?: () => Promise<string>;
  };
  expect(typeof mod.measurementIdentity).toBe("function");
  expect(await mod.measurementIdentity?.()).toBe(expected);

  const siteRoot = mkdtempSync(join(tmpdir(), "site-capture-"));
  try {
    await writeFixtureSite(siteRoot);
    await captureSite(siteRoot, null);
    const manifest = await readManifest(siteRoot);
    expect(manifest.measurement_hash).toBe(expected);
  } finally {
    rmSync(siteRoot, { recursive: true, force: true });
  }
});

test("real capture persists missing-menu failure and its screenshot", async () => {
  const siteRoot: string = mkdtempSync(join(tmpdir(), "site-capture-menuless-"));
  const browser: Awaited<ReturnType<typeof pageMeasure.launchIsolatedBrowser>> = await pageMeasure.launchIsolatedBrowser();
  try {
    await writeFixtureSite(siteRoot);
    await captureSite(siteRoot, browser);
    const manifest: Awaited<ReturnType<typeof readManifest>> = await readManifest(siteRoot);
    const menu: ManifestCapture = manifest.pages
      .flatMap((page: ManifestPageEntry): ManifestCapture[] => page.captures)
      .find((capture: ManifestCapture): boolean => capture.state === "menu-open")!;
    const captureDir: string = join(siteRoot, "08-review", "capture");
    const measured: { menu_open: pageMeasure.MenuOpenMeasure } = JSON.parse(
      await readFile(join(captureDir, menu.measured_json), "utf8"),
    );
    expect(measured.menu_open).toEqual({
      open: false,
      controls: 0,
      last_link_visible: false,
      closes: { tap: { closed: false, focus_on_toggle: false } },
      js_off: { opens: false, closes: false },
    });
    expect(sha256(await readFile(join(captureDir, menu.png)))).toBe(menu.png_sha256);
  } finally {
    await pageMeasure.closeBrowser(browser);
    rmSync(siteRoot, { recursive: true, force: true });
  }
}, 240000);

test("stub capture adds state entries: filenames, heights, page placement", async () => {
  const siteRoot = mkdtempSync(join(tmpdir(), "site-capture-"));
  try {
    await writeFixtureSite(siteRoot);
    await captureSite(siteRoot, null);
    const { pages } = await readManifest(siteRoot);
    const captureDir = join(siteRoot, "08-review", "capture");

    const home = pages.find((page) => page.url_path === "/");
    const a = pages.find((page) => page.url_path === "/a");
    const b = pages.find((page) => page.url_path === "/b");
    // grouped-site-nav criterion 7: nav-groups rides the desktop header
    // width set; the stub emits a passing open-panel shape at each width.
    expect(home?.captures.map((c) => [c.state, c.width, c.height])).toEqual([
      ["default", 360, 800],
      ["default", 1440, 800],
      ["menu-open", 390, 844],
      ["header", 360, 800],
      ["header", 390, 800],
      ["header", 1024, 800],
      ["header", 1440, 800],
      ["nav-groups", 1024, 800],
      ["nav-groups", 1440, 800],
    ]);
    expect(a?.captures.map((c) => [c.state, c.width, c.height])).toEqual([
      ["default", 360, 800],
      ["default", 1440, 800],
    ]);
    // Longest page is /b (not in the default page set): appended for its
    // scrolled and anchor captures only.
    expect(b?.page_kind).toBe("article");
    expect(b?.captures.map((c) => [c.state, c.width, c.height])).toEqual([
      ["scrolled", 1440, 800],
      ["anchor", 1440, 800],
    ]);

    for (const page of pages) {
      for (const capture of page.captures) {
        const pngPath = join(captureDir, capture.png);
        const jsonPath = join(captureDir, capture.measured_json);
        expect(existsSync(pngPath)).toBe(true);
        expect(existsSync(jsonPath)).toBe(true);
        expect(capture.png_sha256).toBe(
          sha256(Buffer.from(await readFile(pngPath))),
        );
      }
    }

    expect(home?.captures.map((c) => c.png)).toEqual([
      "home-360.png",
      "home-1440.png",
      "home-390-menu-open.png",
      "home-360-header.png",
      "home-390-header.png",
      "home-1024-header.png",
      "home-1440-header.png",
      "home-1024-nav-groups.png",
      "home-1440-nav-groups.png",
    ]);
    expect(b?.captures.map((c) => c.png)).toEqual([
      "b-1440-scrolled.png",
      "b-1440-anchor.png",
    ]);

    const menuJson = JSON.parse(
      (await readFile(join(captureDir, "home-390-menu-open.json"))).toString("utf8"),
    ) as Record<string, unknown>;
    expect(menuJson.url_path).toBe("/");
    expect(menuJson.width).toBe(390);
    expect(menuJson.height).toBe(844);
    expect(menuJson.state).toBe("menu-open");
    expect(menuJson.menu_open).toEqual({
      open: true,
      controls: 1,
      last_link_visible: true,
      closes: { tap: { closed: true, focus_on_toggle: true } },
      js_off: { opens: true, closes: true },
    });
    expect(menuJson.stub).toBe(true);

    const phoneHeader = JSON.parse(
      (await readFile(join(captureDir, "home-360-header.json"))).toString("utf8"),
    ) as Record<string, unknown>;
    expect(phoneHeader.state).toBe("header");
    expect(phoneHeader.width).toBe(360);
    expect(phoneHeader.header_fit).toEqual({
      brand_clipped: false,
      brand_text: "stub",
      broken_labels: 0,
      clip_ancestors: [],
      label_lines: [],
      overflow_x_px: 0,
      toggle_visible: true,
    });
    const phoneHeader390 = JSON.parse(
      (await readFile(join(captureDir, "home-390-header.json"))).toString("utf8"),
    ) as Record<string, unknown>;
    expect(phoneHeader390.header_fit).toEqual(phoneHeader.header_fit);
    const desktopHeader = JSON.parse(
      (await readFile(join(captureDir, "home-1024-header.json"))).toString("utf8"),
    ) as Record<string, unknown>;
    expect(desktopHeader.header_fit).toEqual({
      form: "inline",
      wrapped: false,
      broken_labels: 0,
      label_lines: [],
      overflow_px: 0,
      links: 3,
      rows: 1,
    });

    const navGroups1024 = JSON.parse(
      (await readFile(join(captureDir, "home-1024-nav-groups.json"))).toString("utf8"),
    ) as Record<string, unknown>;
    expect(navGroups1024.state).toBe("nav-groups");
    expect(navGroups1024.nav_groups).toEqual({
      groups: 2,
      overflow_px: 0,
      hidden_links: 0,
    });
    const navGroups1440 = JSON.parse(
      (await readFile(join(captureDir, "home-1440-nav-groups.json"))).toString("utf8"),
    ) as Record<string, unknown>;
    expect(navGroups1440.nav_groups).toEqual(navGroups1024.nav_groups);

    const anchorJson = JSON.parse(
      (await readFile(join(captureDir, "b-1440-anchor.json"))).toString("utf8"),
    ) as Record<string, unknown>;
    expect(anchorJson.state).toBe("anchor");
    expect(anchorJson.anchor).toEqual({
      target_visible: true,
      covered_by_pinned: false,
    });

    const scrolledJson = JSON.parse(
      (await readFile(join(captureDir, "b-1440-scrolled.json"))).toString("utf8"),
    ) as Record<string, unknown>;
    expect(scrolledJson.scrolled).toEqual({
      scroll_y: 0,
      pinned_visible: true,
    });
  } finally {
    rmSync(siteRoot, { recursive: true, force: true });
  }
});

// site-design-contract D1: the capture manifest binds the package hash so
// a declared package-file change invalidates captures and peer pairs. A
// packaged site emits site_package_hash; a pooled site omits the key.
test("manifest carries site_package_hash for a packaged site only", async () => {
  const packaged = mkdtempSync(join(tmpdir(), "site-capture-package-"));
  try {
    await writeFixtureSite(packaged);
    const packageDir = join(packaged, "05-design-system", "site-design");
    await mkdir(join(packageDir, "templates"), { recursive: true });
    await writeFile(
      join(packageDir, "manifest.json"),
      JSON.stringify({
        manifest_version: 2,
        templates: { home: "templates/home.html" },
      }),
    );
    await writeFile(
      join(packageDir, "templates", "home.html"),
      "<html><body>{{{body}}}</body></html>",
    );
    await captureSite(packaged, null);
    const manifest = await readManifest(packaged);
    expect(manifest.site_package_hash).toBe(await sitePackageHash(packaged));
  } finally {
    rmSync(packaged, { recursive: true, force: true });
  }

  const pooled = mkdtempSync(join(tmpdir(), "site-capture-pooled-"));
  try {
    await writeFixtureSite(pooled);
    await captureSite(pooled, null);
    const manifest = await readManifest(pooled);
    expect("site_package_hash" in manifest).toBe(false);
  } finally {
    rmSync(pooled, { recursive: true, force: true });
  }
});

test("stub capture is byte-deterministic across reruns", async () => {
  const siteRoot = mkdtempSync(join(tmpdir(), "site-capture-"));
  try {
    await writeFixtureSite(siteRoot);
    await captureSite(siteRoot, null);
    const first = await readManifest(siteRoot);
    const firstDir = readdirSync(join(siteRoot, "08-review", "capture")).sort();

    await captureSite(siteRoot, null);
    const second = await readManifest(siteRoot);
    const secondDir = readdirSync(join(siteRoot, "08-review", "capture")).sort();

    expect(second.bytes.equals(first.bytes)).toBe(true);
    expect(secondDir).toEqual(firstDir);
  } finally {
    rmSync(siteRoot, { recursive: true, force: true });
  }
});

// anchor-visible-target: firstHeadingId stays the job gate, so a longest
// page with no h2 id emits no anchor capture at all (kept behaviour).
test("a longest page with no h2 id emits no anchor capture", async () => {
  const siteRoot = mkdtempSync(join(tmpdir(), "site-capture-no-h2-"));
  try {
    await writeFixtureSite(siteRoot);
    await writeFile(
      join(siteRoot, "07-build", "dist", "b", "index.html"),
      "<html><body><h1>b</h1><p>no headings with ids</p></body></html>",
    );
    await captureSite(siteRoot, null);
    const { pages } = await readManifest(siteRoot);
    const b = pages.find((page) => page.url_path === "/b");
    expect(b?.captures.map((c) => c.state)).toEqual(["scrolled"]);
  } finally {
    rmSync(siteRoot, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// F1 regression: server-observed failed requests are attributed to the job
// that ran them, not leaked into the next job's entry. The longest page /b
// loads a missing subresource, so only /b's scrolled and anchor entries may
// carry it; home and /a stay clean.
// ---------------------------------------------------------------------------

// Capture runs on the managed Playwright Chromium; no desktop binary needed.
const DIST_PAGE = (body: string): string =>
  [
    "<!doctype html><html><head><style>",
    "header.site-header { padding: 1rem 0; }",
    ".site-menu > summary { cursor: pointer; }",
    "</style></head><body>",
    '<header class="site-header"><div class="container">',
    '<details class="site-menu menu-sheet"><summary>Menu</summary>',
    '<nav aria-label="Site"><ul><li><a href="/a">A</a></li></ul></nav>',
    "</details></div></header>",
    "<main>" + body + "</main></body></html>",
  ].join("\n");

{
  test(
    "anchor capture navigates at final viewport: reflow cannot strand the target under the header",
    async () => {
      // One spacer, tall only below 1000px: the browser default viewport
      // is ~780 wide, so navigating there first and resizing to 1440
      // collapses 1300px of content under a settled scroll position and
      // strands the target under the sticky header. Viewport-first
      // navigation measures clear. Recorded live as covered_by_pinned
      // on renderer output that measures clear in isolation (#18).
      const dir = mkdtempSync(join(tmpdir(), "anchor-order-"));
      const html = [
        "<!doctype html><html><head><style>",
        "header[data-behaviour=pinned] { position: sticky; top: 0; height: 60px; }",
        "h2 { scroll-margin-top: 120px; }",
        ".spacer { height: 100px; }",
        ".tail { height: 3000px; }",
        "@media (max-width: 1000px) { .spacer { height: 1400px; } }",
        "</style></head>",
        '<body><header data-behaviour="pinned">brand</header><main>',
        '<div class="spacer"></div>',
        '<h2 id="target">Section target</h2><p>body copy under the target heading.</p>',
        '<div class="tail"></div>',
        "</main></body></html>",
      ].join("\n");
      await writeFile(join(dir, "index.html"), html);
      const server = await serveStatic(dir, null);
      const browser = await pageMeasure.launchIsolatedBrowser();
      try {
        const measured = await pageMeasure.captureAnchor(browser, server.origin, "target", 1440, 800, null);
        expect(measured.target_visible).toBe(true);
        expect(measured.covered_by_pinned).toBe(false);
      } finally {
        await pageMeasure.closeBrowser(browser);
        await server.close();
        rmSync(dir, { recursive: true, force: true });
      }
    },
    240000,
  );
  test(
    "failed subresource requests land in their own job's entry only",
    async () => {
      const siteRoot = mkdtempSync(join(tmpdir(), "site-capture-failed-"));
      const browser = await pageMeasure.launchIsolatedBrowser();
      try {
        await writeFixtureSite(siteRoot);
        const dist = join(siteRoot, "07-build", "dist");
        await writeFile(join(dist, "index.html"), DIST_PAGE("<h1>home</h1>"));
        await writeFile(join(dist, "a", "index.html"), DIST_PAGE("<h1>a</h1>"));
        await writeFile(
          join(dist, "b", "index.html"),
          DIST_PAGE(
            '<h1>b</h1><img src="/missing-b.png"><h2 id="sec-1">S1</h2>',
          ),
        );
        await captureSite(siteRoot, browser);

        const captureDir = join(siteRoot, "08-review", "capture");
        const { pages } = await readManifest(siteRoot);
        for (const page of pages) {
          for (const capture of page.captures) {
            const measured = JSON.parse(
              (await readFile(
                join(captureDir, capture.measured_json),
              )).toString("utf8"),
            ) as { failed_requests: string[] };
            // /b is the longest page: scrolled + anchor ran there and are the
            // only entries allowed to see /missing-b.png.
            if (page.url_path === "/b") {
              expect(measured.failed_requests).toEqual(["/missing-b.png"]);
            } else {
              expect(measured.failed_requests).toEqual([]);
            }
          }
        }
      } finally {
        await pageMeasure.closeBrowser(browser);
        rmSync(siteRoot, { recursive: true, force: true });
      }
    },
    240000,
  );
}
