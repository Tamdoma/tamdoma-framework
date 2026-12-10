// Per-site rendered capture for the satellite review (satellite-review plan D2/D3/D4).
// One helper shared by prepare-rendered-review (initial capture and recapture
// after a re-render; the caller holds the single browser launch per run). The caller decides the browser: a live IsolatedBrowser from
// page-measure, or null under SATELLITE_REVIEW_CAPTURE_STUB for deterministic
// test captures. Writes <siteRoot>/08-review/capture/manifest.json plus
// <slug>-<width>.png/.json per captured page.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeJsonAtomic } from "./atomic-write";
import { buildRecordPath } from "./build-record";
import { hasSitePackage, sitePackageHash } from "./site-design";
import {
  captureAnchor,
  captureMenuOpen,
  captureNavGroupsOpen,
  capturePage,
  captureScrolled,
  measureHeaderFit,
  measurePhoneHeader,
  openCaseBrowser,
  closeCaseBrowser,
  type IsolatedBrowser,
} from "./page-measure.mjs";
import { serveStatic } from "./static-http.mjs";
import { treeHash } from "./tree-hash";

export const CAPTURE_WIDTHS = [360, 1440] as const;
export const HEADER_MEASURE_WIDTHS = [360, 390, 1024, 1440] as const;
// The phone shell evidence: one menu-open capture of home at the phone
// review width. Exported so the variety-evidence completeness check and the
// capture job read one source.
export const MENU_OPEN_CAPTURE = { width: 390, height: 844 } as const;
const CAPTURE_SCHEMA_VERSION = "1.0.0";

// Live captures take one CDP browser context per site on the caller's shared
// browser (site-nav D6); the runner reports contexts against launches.
export const captureStats = { contexts: 0 };

export class SiteCaptureHalt extends Error {
  constructor(
    public readonly code: string,
    detail: string,
  ) {
    super(`HALT: ${code}: ${detail}`);
    this.name = "SiteCaptureHalt";
  }
}

export interface SitemapPage {
  url_path: string;
  page_kind: string;
  depth?: number;
  slug?: string;
}

export interface CapturePageSpec {
  url_path: string;
  page_kind: string;
}

export type CaptureState =
  | "default"
  | "menu-open"
  | "scrolled"
  | "anchor"
  | "header"
  | "nav-groups";

export interface CaptureEntry {
  width: number;
  height: number;
  state: CaptureState;
  png: string;
  measured_json: string;
  png_sha256: string;
}

export interface ManifestPage {
  url_path: string;
  page_kind: string;
  captures: CaptureEntry[];
}

const sha256Bytes = (bytes: Buffer | string): string =>
  createHash("sha256").update(bytes).digest("hex");

const sha256File = async (filePath: string): Promise<string> =>
  sha256Bytes(
    existsSync(filePath) ? await readFile(filePath) : Buffer.from(""),
  );

// Measurement identity (package-chrome-measure D2/D3): one sha256 over the
// LF-normalized bytes of the two measurement sources, so a source-only
// change invalidates every stored capture. peer-capture-freshness dropped
// prepare-rendered-review.ts from the set: prep orchestrates captures but
// never measures, so a prep edit must not invalidate captures. Content only
// — no path strings enter the hash, so identical sources hash identically
// across checkouts.
const MEASUREMENT_SOURCE_FILES = [
  "page-measure.mjs",
  "satellite-site-capture.ts",
] as const;

export const measurementIdentity = async (): Promise<string> => {
  // SATELLITE_MEASUREMENT_SOURCE_DIR redirects the libraries dir the
  // relative source paths resolve from; test fixtures point it at a copy so
  // the real sources in the checkout are never written.
  const libDir =
    process.env.SATELLITE_MEASUREMENT_SOURCE_DIR ??
    path.dirname(fileURLToPath(import.meta.url));
  const normalized = await Promise.all(
    MEASUREMENT_SOURCE_FILES.map(async (rel) =>
      (await readFile(path.resolve(libDir, rel), "utf8")).replace(
        /\r\n?/g,
        "\n",
      ),
    ),
  );
  return sha256Bytes(normalized.join(""));
};

// /404 ships as dist/404.html; every other route is <path>/index.html.
export const pageDistFile = (urlPath: string): string =>
  urlPath === "/404"
    ? "404.html"
    : urlPath === "/"
      ? "index.html"
      : `${urlPath.slice(1)}/index.html`;

// Non-default captures land under <slug>-<width>-<state>; default filenames
// keep <slug>-<width> so existing consumers see identical bytes (site-nav D7).
const captureStem = (slug: string, width: number, state: CaptureState): string =>
  state === "default" ? `${slug}-${width}` : `${slug}-${width}-${state}`;

// Home (the `/` entry when present, else the first `home`-kind page) plus one
// page per emitted kind; the first depth>=2 page and /404 (when dist emits
// 404.html) are added on top (satellite-review plan D4).
export const capturePageSet = (
  pages: SitemapPage[],
  has404: boolean,
): CapturePageSpec[] => {
  const out: CapturePageSpec[] = [];
  const seenPaths = new Set<string>();
  const seenKinds = new Set<string>();
  const push = (page: SitemapPage): void => {
    if (seenPaths.has(page.url_path)) return;
    seenPaths.add(page.url_path);
    out.push({ url_path: page.url_path, page_kind: page.page_kind });
  };
  const home = pages.find((page) => page.url_path === "/") ?? pages.find((page) => page.page_kind === "home");
  if (home !== undefined) {
    seenKinds.add(home.page_kind);
    push(home);
  }
  for (const page of pages) {
    if (seenKinds.has(page.page_kind)) continue;
    seenKinds.add(page.page_kind);
    push(page);
  }
  const deep = pages.find((page) => (page.depth ?? 0) >= 2);
  if (deep) push(deep);
  if (has404) push({ url_path: "/404", page_kind: "not_found" });
  return out;
};

export const captureSlug = (urlPath: string): string =>
  urlPath === "/"
    ? "home"
    : urlPath === "/404"
      ? "404"
      : urlPath.slice(1).replace(/\//g, "-");

export const readSitemap = async (
  siteRoot: string,
  siteId: string,
): Promise<SitemapPage[]> => {
  const sitemapPath = path.join(siteRoot, "03-ia", "sitemap.json");
  let value: unknown;
  try {
    value = JSON.parse(await readFile(sitemapPath, "utf8"));
  } catch (error) {
    throw new SiteCaptureHalt(
      "SITEMAP_MISSING",
      `site=${siteId} path=${sitemapPath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const pages = (value as { pages?: unknown }).pages;
  if (!Array.isArray(pages))
    throw new SiteCaptureHalt(
      "SITEMAP_INVALID",
      `site=${siteId} path=${sitemapPath}: pages not an array`,
    );
  return pages.map((entry): SitemapPage => {
    const page = entry as SitemapPage;
    if (
      typeof page.url_path !== "string" ||
      typeof page.page_kind !== "string"
    ) {
      throw new SiteCaptureHalt(
        "SITEMAP_INVALID",
        `site=${siteId} path=${sitemapPath}: page missing url_path or page_kind`,
      );
    }
    return page;
  });
};

// Markdown-byte ranking shared by the review's longest-page pick and the
// save check's anchor walk (header-in-view D1): pages ranked by most
// post-frontmatter markdown bytes, ties in sorted-filename order so the
// first entry is the page longestSitemapPage has always picked. Reads
// 04-content/pages like site-dist.collectSources; a sitemap route without a
// page file cannot happen on a built site, so a missing directory ranks
// nothing and the extra captures / anchor measure skip.
const FM_SPLIT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;

export const rankedSitemapPages = async (
  siteRoot: string,
  sitemap: SitemapPage[],
): Promise<SitemapPage[]> => {
  let names: string[];
  try {
    names = (await readdir(path.join(siteRoot, "04-content", "pages"))).filter(
      (name) => name.endsWith(".md"),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return [];
  }
  const inSitemap = new Set(sitemap.map((page) => page.url_path));
  const ranked: Array<{ page: SitemapPage; bytes: number; name: string }> = [];
  for (const name of names.sort()) {
    const match = (await readFile(
      path.join(siteRoot, "04-content", "pages", name),
      "utf8",
    )).match(FM_SPLIT);
    if (!match) continue;
    const urlPath = /^url_path:\s*["']?([^"'\s]+)["']?\s*$/m.exec(
      match[1],
    )?.[1];
    if (urlPath === undefined || !inSitemap.has(urlPath)) continue;
    const page = sitemap.find((entry) => entry.url_path === urlPath);
    if (page === undefined) continue;
    ranked.push({ page, bytes: Buffer.byteLength(match[2]), name });
  }
  ranked.sort(
    (a, b) => b.bytes - a.bytes || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  );
  return ranked.map((entry) => entry.page);
};

const longestSitemapPage = async (
  siteRoot: string,
  sitemap: SitemapPage[],
): Promise<SitemapPage | null> =>
  (await rankedSitemapPages(siteRoot, sitemap))[0] ?? null;

// Anchor target = the page's first <h2 id="..."> in emitted dist HTML (U2
// guarantees h2/h3 ids). No h2 id means no anchor capture for the site.
export const firstHeadingId = async (file: string): Promise<string | null> =>
  /<h2[^>]*\sid="([^"]+)"/.exec(await readFile(file, "utf8"))?.[1] ?? null;

const stubMeasuredJson = (
  urlPath: string,
  width: number,
): Record<string, unknown> => ({
  url_path: urlPath,
  width,
  overflow_x_px: 0,
  console_errors: [],
  request_hosts: ["127.0.0.1"],
  failed_requests: [],
  fonts_rendered: { status: "loaded", fonts: [] },
  focus_order: [],
  contrast_pairs: [],
  reduced_motion_visibility: { hidden_count: 0, newly_hidden: [] },
  js_off_visibility: { text_chars: 0, text_chars_delta: 0 },
  motion_observed: [],
  root_absolute_refs: [],
  structure_signature: { section_order: [], sections: [] },
  stub: true,
});

// One opaque 1x1 PNG so hash bindings behave identically to real captures.
const STUB_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// One capture job: a page-set default entry or a site-nav D7 state capture
// (anchor_id only for state "anchor"). Jobs group by url_path so extras land
// on the longest page's ManifestPage even when it is outside the default set.
interface CaptureJob {
  url_path: string;
  page_kind: string;
  width: number;
  height: number;
  state: CaptureState;
  anchor_id: string | null;
}

type StateCaptureState = Exclude<CaptureState, "default">;

// measured_json key per state (site-nav D8 shapes).
const STATE_FIELD: Record<StateCaptureState, string> = {
  "menu-open": "menu_open",
  scrolled: "scrolled",
  anchor: "anchor",
  header: "header_fit",
  "nav-groups": "nav_groups",
};

// Stub values keep pass-shaped, deterministic bytes for every state.
// phone-chrome-fit, package-desktop-nav: header is width-polymorphic — the
// desktop form shape at 1024/1440, the phone shape at 360/390 (same capture
// contract verify gates).
const PHONE_HEADER_STUB: Record<string, unknown> = {
  brand_clipped: false,
  brand_text: "stub",
  broken_labels: 0,
  clip_ancestors: [],
  label_lines: [],
  overflow_x_px: 0,
  toggle_visible: true,
};
const STUB_STATE_MEASURE: Record<StateCaptureState, Record<string, unknown>> = {
  "menu-open": {
    open: true,
    controls: 1,
    last_link_visible: true,
    closes: { tap: { closed: true, focus_on_toggle: true } },
    js_off: { opens: true, closes: true },
  },
  scrolled: { scroll_y: 0, pinned_visible: true },
  anchor: { target_visible: true, covered_by_pinned: false },
  header: {
    form: "inline",
    wrapped: false,
    broken_labels: 0,
    label_lines: [],
    overflow_px: 0,
    links: 3,
    rows: 1,
  },
  "nav-groups": { groups: 2, overflow_px: 0, hidden_links: 0 },
};

const stubStateJson = (job: CaptureJob): Record<string, unknown> => ({
  url_path: job.url_path,
  width: job.width,
  height: job.height,
  state: job.state,
  [STATE_FIELD[job.state as StateCaptureState]]:
    job.state === "header" && job.width < 1024
      ? PHONE_HEADER_STUB
      : STUB_STATE_MEASURE[job.state as StateCaptureState],
  failed_requests: [],
  stub: true,
});

// Extras on top of the default page set (site-nav plan D7): home menu-open at
// 390x844, the longest page scrolled and anchor-arrival at 1440, home
// header-fit at 1024 and 1440. Home is the page-set's first entry ("/" or the
// first home-kind page); a longest page without an h2 id skips its anchor job.
const stateCaptureJobs = async (
  siteRoot: string,
  sitemap: SitemapPage[],
  pages: CapturePageSpec[],
): Promise<CaptureJob[]> => {
  const kindOf = (urlPath: string): string =>
    sitemap.find((page) => page.url_path === urlPath)?.page_kind ??
    pages.find((page) => page.url_path === urlPath)?.page_kind ??
    "";
  const homePath = pages[0]?.url_path ?? "/";
  const longest = await longestSitemapPage(siteRoot, sitemap);
  const jobs: CaptureJob[] = [];
  const push = (
    urlPath: string,
    job: Omit<CaptureJob, "url_path" | "page_kind">,
  ): void => {
    jobs.push({ url_path: urlPath, page_kind: kindOf(urlPath), ...job });
  };
  push(homePath, { width: MENU_OPEN_CAPTURE.width, height: MENU_OPEN_CAPTURE.height, state: "menu-open", anchor_id: null });
  if (longest !== null) {
    push(longest.url_path, { width: 1440, height: 800, state: "scrolled", anchor_id: null });
    // Missing dist files halt SITEMAP_PAGE_MISSING in captureSitePages; do not
    // read them here.
    const longestFile = path.join(
      siteRoot,
      "07-build",
      "dist",
      pageDistFile(longest.url_path),
    );
    const anchorId = existsSync(longestFile)
      ? await firstHeadingId(longestFile)
      : null;
    if (anchorId !== null) {
      push(longest.url_path, { width: 1440, height: 800, state: "anchor", anchor_id: anchorId });
    }
  }
  // Phone header captures at the review's phone widths (phone-chrome-fit):
  // measured on the visible chrome, the header_fit value is the phone shape.
  for (const width of HEADER_MEASURE_WIDTHS) {
    push(homePath, { width, height: 800, state: "header", anchor_id: null });
  }
  // grouped-site-nav D5: nav-groups rides the desktop header widths only.
  for (const width of [1024, 1440] as const) {
    push(homePath, { width, height: 800, state: "nav-groups", anchor_id: null });
  }
  return jobs;
};

const isCaptureRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

// peer-capture-freshness: the variety unit (rendered-satellite-variety.md
// Step 2) reads the default captures per judged kind at both capture widths,
// the home header captures at the desktop widths, and the home menu-open
// capture at the phone width. A peer manifest missing any of those is
// incomplete variety evidence, so the peer recaptures. The judged kinds are
// the caller's input, derived from the live sitemap; a kind with no default
// capture at either width across its pages — or no page at all — is
// incomplete. scrolled, anchor and
// nav-groups are never required — Step 2 names them not variety evidence,
// and anchor is absent by design on longest pages without an h2 id. Entries
// without a string state or a numeric width count as absent, so a malformed
// manifest recaptures like a missing one. Only the manifest is inspected:
// it is the capture record reviewFreshness already trusts.
export const captureVarietyEvidenceComplete = (
  pages: unknown,
  kinds: readonly string[]
): boolean => {
  if (!Array.isArray(pages)) return false;
  const states = new Set<string>();
  // The variety unit judges a default at both widths on the same captured
  // page, so each judged kind needs one page whose own default captures
  // cover both capture widths; widths split across two pages of the kind
  // (the per-kind sample and the depth-two sample share a kind in the real
  // capture layout) are incomplete evidence.
  const kindComplete = new Map<string, boolean>();
  for (const kind of kinds) kindComplete.set(kind, false);
  for (const page of pages) {
    if (!isCaptureRecord(page) || !Array.isArray(page.captures)) return false;
    const pageWidths = new Set<number>();
    for (const capture of page.captures) {
      if (!isCaptureRecord(capture)) continue;
      if (typeof capture.state !== "string" || typeof capture.width !== "number") {
        continue;
      }
      if (capture.state === "default") pageWidths.add(capture.width);
      states.add(`${capture.state}@${capture.width}`);
    }
    if (
      typeof page.page_kind === "string" &&
      kindComplete.has(page.page_kind) &&
      CAPTURE_WIDTHS.every((width) => pageWidths.has(width))
    ) {
      kindComplete.set(page.page_kind, true);
    }
  }
  for (const complete of kindComplete.values()) {
    if (!complete) return false;
  }
  return (
    states.has(`menu-open@${MENU_OPEN_CAPTURE.width}`) &&
    states.has("header@1024") &&
    states.has("header@1440")
  );
};

const captureSitePages = async (
  browser: IsolatedBrowser | null,
  siteRoot: string,
  siteId: string,
  pages: CapturePageSpec[],
  sitemap: SitemapPage[],
): Promise<ManifestPage[]> => {
  const dist = path.join(siteRoot, "07-build", "dist");
  const captureDir = path.join(siteRoot, "08-review", "capture");
  await mkdir(captureDir, { recursive: true });

  const jobs: CaptureJob[] = [];
  for (const page of pages) {
    for (const width of CAPTURE_WIDTHS) {
      jobs.push({
        url_path: page.url_path,
        page_kind: page.page_kind,
        width,
        height: 800,
        state: "default",
        anchor_id: null,
      });
    }
  }
  jobs.push(...(await stateCaptureJobs(siteRoot, sitemap, pages)));

  // Dist files for the default set plus every extra target must exist.
  for (const urlPath of new Set(jobs.map((job) => job.url_path))) {
    const file = path.join(dist, pageDistFile(urlPath));
    if (!existsSync(file)) {
      throw new SiteCaptureHalt(
        "SITEMAP_PAGE_MISSING",
        `site=${siteId} url_path=${urlPath} file=${file}`,
      );
    }
  }

  // Pages in default-set order, extras-only pages appended on first
  // appearance; each page's captures stay in job order.
  const pageJobs = new Map<string, CaptureJob[]>();
  for (const job of jobs) {
    const list = pageJobs.get(job.url_path) ?? [];
    list.push(job);
    pageJobs.set(job.url_path, list);
  }

  if (browser === null) {
    // SATELLITE_REVIEW_CAPTURE_STUB: deterministic captures, no browser.
    const results: ManifestPage[] = [];
    for (const [urlPath, ownJobs] of pageJobs) {
      const slug = captureSlug(urlPath);
      const captures: CaptureEntry[] = [];
      for (const job of ownJobs) {
        const stem = captureStem(slug, job.width, job.state);
        const png = `${stem}.png`;
        const measuredJson = `${stem}.json`;
        const measured =
          job.state === "default"
            ? stubMeasuredJson(urlPath, job.width)
            : stubStateJson(job);
        await writeFile(path.join(captureDir, png), STUB_PNG);
        await writeFile(
          path.join(captureDir, measuredJson),
          `${JSON.stringify(measured, null, 2)}\n`,
        );
        captures.push({
          width: job.width,
          height: job.height,
          state: job.state,
          png,
          measured_json: measuredJson,
          png_sha256: sha256Bytes(STUB_PNG),
        });
      }
      results.push({
        url_path: urlPath,
        page_kind: ownJobs[0]?.page_kind ?? "",
        captures,
      });
    }
    return results;
  }

  const caseBrowser = await openCaseBrowser(browser);
  captureStats.contexts += 1;
  const server = await serveStatic(dist, null);
  try {
    const results: ManifestPage[] = [];
    for (const [urlPath, ownJobs] of pageJobs) {
      const slug = captureSlug(urlPath);
      const captures: CaptureEntry[] = [];
      for (const job of ownJobs) {
        const stem = captureStem(slug, job.width, job.state);
        const png = `${stem}.png`;
        const measuredJson = `${stem}.json`;
        const pngPath = path.join(captureDir, png);
        const url = `${server.origin}${urlPath}`;
        // server.requests accumulates across the run: this job's failures are
        // the delta between the pre-capture length and now. Snapshotting the
        // whole log would attach earlier jobs' failures here, and the last
        // job's would never land anywhere.
        const requestsBefore = server.requests.length;
        const serverFailed = (): string[] =>
          server.requests
            .slice(requestsBefore)
            .filter(
              (request) => request.status >= 400 && request.path !== urlPath,
            )
            .map((request) => request.path)
            .sort();
        let merged: Record<string, unknown>;
        if (job.state === "default") {
          const measured = await capturePage(caseBrowser, url, job.width, pngPath);
          merged = {
            ...measured,
            url_path: urlPath,
            width: job.width,
            failed_requests: [
              ...new Set([...measured.failed_requests, ...serverFailed()]),
            ].sort(),
          };
        } else {
          const measured =
            job.state === "menu-open"
              ? await captureMenuOpen(caseBrowser, url, job.width, job.height, pngPath)
              : job.state === "scrolled"
                ? await captureScrolled(caseBrowser, url, job.width, job.height, pngPath)
                : job.state === "anchor"
                  ? await captureAnchor(caseBrowser, url, job.anchor_id ?? "", job.width, job.height, pngPath)
                  : job.state === "nav-groups"
                    ? await captureNavGroupsOpen(caseBrowser, url, job.width, job.height, pngPath)
                    : job.width < 1024
                      ? await measurePhoneHeader(caseBrowser, url, job.width, job.height, pngPath)
                      : await measureHeaderFit(caseBrowser, url, job.width, job.height, pngPath);
          merged = {
            url_path: urlPath,
            width: job.width,
            height: job.height,
            state: job.state,
            [STATE_FIELD[job.state]]: measured,
            failed_requests: serverFailed(),
          };
        }
        await writeFile(
          path.join(captureDir, measuredJson),
          `${JSON.stringify(merged, null, 2)}\n`,
        );
        captures.push({
          width: job.width,
          height: job.height,
          state: job.state,
          png,
          measured_json: measuredJson,
          png_sha256: sha256Bytes(await readFile(pngPath)),
        });
      }
      results.push({
        url_path: urlPath,
        page_kind: ownJobs[0]?.page_kind ?? "",
        captures,
      });
    }
    return results;
  } finally {
    try {
      await server.close();
    } finally {
      await closeCaseBrowser(caseBrowser);
    }
  }
};

/**
 * Capture one site: sitemap page set, then PNG + measured JSON per page per
 * width through the caller's browser (null = stub captures), then the capture
 * manifest bound to the current build record and dist tree. Returns the
 * manifest path; the manifest's own sha256 is the review's capture binding.
 */
export const captureSite = async (
  siteRoot: string,
  browser: IsolatedBrowser | null,
): Promise<string> => {
  const siteId = path.basename(siteRoot);
  const sitemap = await readSitemap(siteRoot, siteId);
  const pages = capturePageSet(
    sitemap,
    existsSync(path.join(siteRoot, "07-build", "dist", "404.html")),
  );
  const manifestPages = await captureSitePages(
    browser,
    siteRoot,
    siteId,
    pages,
    sitemap,
  );
  const manifest = {
    _schema_version: CAPTURE_SCHEMA_VERSION,
    site_id: siteId,
    build_record_hash: await sha256File(buildRecordPath(siteRoot)),
    dist_tree_hash: await treeHash(path.join(siteRoot, "07-build", "dist"), []),
    measurement_hash: await measurementIdentity(),
    ...(hasSitePackage(siteRoot)
      ? { site_package_hash: await sitePackageHash(siteRoot) }
      : {}),
    pages: manifestPages,
  };
  const manifestPath = path.join(
    siteRoot,
    "08-review",
    "capture",
    "manifest.json",
  );
  await writeJsonAtomic(manifestPath, manifest, {
    type: "object",
    required: [
      "_schema_version",
      "site_id",
      "build_record_hash",
      "dist_tree_hash",
      "measurement_hash",
      "pages",
    ],
    properties: {
      _schema_version: { const: CAPTURE_SCHEMA_VERSION },
      site_id: { type: "string", minLength: 1 },
      build_record_hash: { type: "string", pattern: "^[0-9a-f]{64}$" },
      dist_tree_hash: { type: "string", pattern: "^[0-9a-f]{64}$" },
      measurement_hash: { type: "string", pattern: "^[0-9a-f]{64}$" },
      site_package_hash: { type: "string", pattern: "^[0-9a-f]{64}$" },
      pages: { type: "array", minItems: 1 },
    },
  });
  return manifestPath;
};
