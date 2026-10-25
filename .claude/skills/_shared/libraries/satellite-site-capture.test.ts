import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as pageMeasure from "./page-measure.mjs";
import { serveStatic } from "./static-http.mjs";
import { captureSite } from "./satellite-site-capture";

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
): Promise<{ bytes: Buffer; pages: ManifestPageEntry[] }> => {
  const bytes = await readFile(
    join(siteRoot, "08-review", "capture", "manifest.json"),
  );
  return {
    bytes,
    pages: (JSON.parse(bytes.toString("utf8")) as { pages: ManifestPageEntry[] }).pages,
  };
};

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
    expect(home?.captures.map((c) => [c.state, c.width, c.height])).toEqual([
      ["default", 360, 800],
      ["default", 1440, 800],
      ["menu-open", 390, 844],
      ["header", 360, 800],
      ["header", 390, 800],
      ["header", 1024, 800],
      ["header", 1440, 800],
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
      clip_ancestors: [],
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
    expect(desktopHeader.header_fit).toEqual({ rows: 1, overflow_px: 0 });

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

// homepage-chain-recording G9 twin: a designed homepage's stub
// design_profile must carry the design stack verify expects on "/" (the
// manifest's own font roles), while non-designed pages keep the profile
// stack. Before the fix the stub emitted the profile stack for "/" too, so
// a spine verify leg under SATELLITE_REVIEW_CAPTURE_STUB would halt
// RENDERED_PROFILE_DEFECT on any designed homepage.
test("stub design_profile carries the homepage design stack on /", async () => {
  const siteRoot = mkdtempSync(join(tmpdir(), "site-capture-design-"));
  try {
    await writeFixtureSite(siteRoot);
    await writeFile(
      join(siteRoot, "07-build", "variant-assignment.json"),
      JSON.stringify({ renderer_version: "1.11.0", profile: "prof-serif-led" }),
    );
    await mkdir(join(siteRoot, "05-design-system", "homepage-design"), {
      recursive: true,
    });
    await writeFile(
      join(siteRoot, "05-design-system", "homepage-design", "manifest.json"),
      JSON.stringify({
        manifest_version: 1,
        direction: "test",
        palette: {},
        fonts: [
          {
            family: "Fraunces",
            role: "heading",
            fallback: "serif",
            source: "fontsource",
            version: "1",
            licence: "OFL-1.1",
            licence_path: "licence-fraunces.txt",
            files: [{ path: "fonts/fraunces.woff2", sha256: "0".repeat(64) }],
          },
          {
            family: "Lora",
            role: "body",
            fallback: "serif",
            source: "fontsource",
            version: "1",
            licence: "OFL-1.1",
            licence_path: "licence-lora.txt",
            files: [{ path: "fonts/lora.woff2", sha256: "0".repeat(64) }],
          },
        ],
        revision: 1,
        repairs_used: 0,
        acceptance: null,
      }),
    );
    await captureSite(siteRoot, null);
    const captureDir = join(siteRoot, "08-review", "capture");
    const measured = async (name: string): Promise<Record<string, unknown>> =>
      JSON.parse(
        (await readFile(join(captureDir, name))).toString("utf8"),
      ) as Record<string, unknown>;
    const homeProfile = (await measured("home-1440.json"))
      .design_profile as Record<string, unknown>;
    expect(homeProfile.heading_family).toBe("'Fraunces', serif");
    expect(homeProfile.body_family).toBe("'Lora', serif");
    // Non-designed pages keep the variant-assignment profile stack.
    const pageProfile = (await measured("a-1440.json"))
      .design_profile as Record<string, unknown>;
    expect(String(pageProfile.body_family)).toContain("Inter");
    expect(String(pageProfile.heading_family)).toContain("Playfair Display");
  } finally {
    rmSync(siteRoot, { recursive: true, force: true });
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
