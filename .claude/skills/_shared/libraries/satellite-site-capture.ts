// Per-site rendered capture for the satellite review (satellite-review plan D2/D3/D4).
// One helper shared by prepare-rendered-review (initial capture, caller holds the
// single browser launch per run) and apply-review-repair (recapture after a
// re-render). The caller decides the browser: a live IsolatedBrowser from
// page-measure, or null under SATELLITE_REVIEW_CAPTURE_STUB for deterministic
// test captures. Writes <siteRoot>/08-review/capture/manifest.json plus
// <slug>-<width>.png/.json per captured page.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { writeJsonAtomic } from "./atomic-write";
import { buildRecordPath } from "./build-record";
import { capturePage, type IsolatedBrowser } from "./page-measure.mjs";
import { serveStatic } from "./static-http.mjs";
import { treeHash } from "./tree-hash";

export const CAPTURE_WIDTHS = [360, 1440] as const;
const CAPTURE_SCHEMA_VERSION = "1.0.0";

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
}

export interface CapturePageSpec {
  url_path: string;
  page_kind: string;
}

export interface CaptureEntry {
  width: number;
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

const distFile = (urlPath: string): string =>
  urlPath === "/" ? "index.html" : `${urlPath.slice(1)}/index.html`;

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

const captureSitePages = async (
  browser: IsolatedBrowser | null,
  siteRoot: string,
  siteId: string,
  pages: CapturePageSpec[],
): Promise<ManifestPage[]> => {
  const dist = path.join(siteRoot, "07-build", "dist");
  const captureDir = path.join(siteRoot, "08-review", "capture");
  await mkdir(captureDir, { recursive: true });

  for (const page of pages) {
    const file =
      page.url_path === "/404"
        ? path.join(dist, "404.html")
        : path.join(dist, distFile(page.url_path));
    if (!existsSync(file)) {
      throw new SiteCaptureHalt(
        "SITEMAP_PAGE_MISSING",
        `site=${siteId} url_path=${page.url_path} file=${file}`,
      );
    }
  }

  if (browser === null) {
    // SATELLITE_REVIEW_CAPTURE_STUB: deterministic captures, no browser.
    const results: ManifestPage[] = [];
    for (const page of pages) {
      const slug = captureSlug(page.url_path);
      const captures: CaptureEntry[] = [];
      for (const width of CAPTURE_WIDTHS) {
        const png = `${slug}-${width}.png`;
        const measuredJson = `${slug}-${width}.json`;
        await writeFile(path.join(captureDir, png), STUB_PNG);
        await writeFile(
          path.join(captureDir, measuredJson),
          `${JSON.stringify(stubMeasuredJson(page.url_path, width), null, 2)}\n`,
        );
        captures.push({
          width,
          png,
          measured_json: measuredJson,
          png_sha256: sha256Bytes(STUB_PNG),
        });
      }
      results.push({
        url_path: page.url_path,
        page_kind: page.page_kind,
        captures,
      });
    }
    return results;
  }

  const server = await serveStatic(dist, null);
  try {
    const results: ManifestPage[] = [];
    for (const page of pages) {
      const slug = captureSlug(page.url_path);
      const captures: CaptureEntry[] = [];
      for (const width of CAPTURE_WIDTHS) {
        const png = `${slug}-${width}.png`;
        const measuredJson = `${slug}-${width}.json`;
        const pngPath = path.join(captureDir, png);
        const measured = await capturePage(
          browser,
          `${server.origin}${page.url_path}`,
          width,
          pngPath,
        );
        const serverFailed = server.requests
          .filter(
            (request) =>
              request.status >= 400 && request.path !== page.url_path,
          )
          .map((request) => request.path);
        const merged = {
          ...measured,
          url_path: page.url_path,
          width,
          failed_requests: [
            ...new Set([...measured.failed_requests, ...serverFailed]),
          ].sort(),
        };
        await writeFile(
          path.join(captureDir, measuredJson),
          `${JSON.stringify(merged, null, 2)}\n`,
        );
        captures.push({
          width,
          png,
          measured_json: measuredJson,
          png_sha256: sha256Bytes(await readFile(pngPath)),
        });
      }
      results.push({
        url_path: page.url_path,
        page_kind: page.page_kind,
        captures,
      });
    }
    return results;
  } finally {
    await server.close();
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
  const pages = capturePageSet(
    await readSitemap(siteRoot, siteId),
    existsSync(path.join(siteRoot, "07-build", "dist", "404.html")),
  );
  const manifestPages = await captureSitePages(
    browser,
    siteRoot,
    siteId,
    pages,
  );
  const manifest = {
    _schema_version: CAPTURE_SCHEMA_VERSION,
    site_id: siteId,
    build_record_hash: await sha256File(buildRecordPath(siteRoot)),
    dist_tree_hash: await treeHash(path.join(siteRoot, "07-build", "dist"), []),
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
      "pages",
    ],
    properties: {
      _schema_version: { const: CAPTURE_SCHEMA_VERSION },
      site_id: { type: "string", minLength: 1 },
      build_record_hash: { type: "string", pattern: "^[0-9a-f]{64}$" },
      dist_tree_hash: { type: "string", pattern: "^[0-9a-f]{64}$" },
      pages: { type: "array", minItems: 1 },
    },
  });
  return manifestPath;
};
