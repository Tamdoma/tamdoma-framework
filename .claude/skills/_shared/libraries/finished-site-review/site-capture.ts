// Rendered capture for the finished-site review (finished-site-review plan
// D2/D3). Every route in <dist_root>/.build-origin.json's routes[] is served
// as-is (transform: null; the probe fields are the script's own evals) and
// captured at SITE_REVIEW_WIDTHS: <slug>-<width>.png plus a measured JSON that
// adds action_inventory and section_surfaces to capturePage's measured fields.
// The caller decides the browser: a live IsolatedBrowser from page-measure, or
// null under SITE_REVIEW_CAPTURE_STUB for deterministic test captures.
// assertSiteDistRoot is a verbatim TS port of
// dev-build-astro/scripts/lib/dist-dir.js assertDistRoot; do not drift.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { writeJsonAtomic } from "../atomic-write";
import {
  capturePage,
  closePage,
  evalOnPage,
  openPage,
  setViewport,
  type IsolatedBrowser,
} from "../page-measure.mjs";
import { serveStatic } from "../static-http.mjs";

export const SITE_REVIEW_WIDTHS: readonly number[] = [360, 1440];
const CAPTURE_SCHEMA_VERSION = "1.0.0";

export const DIST_ROOT_CODES = Object.freeze([
  "DIST_ROOT_MISSING",
  "DIST_ROOT_LEGACY_FLAG",
  "DIST_ROOT_NOT_FOUND",
  "DIST_ROOT_NOT_DIRECTORY",
  "DIST_ROOT_EMPTY",
  "DIST_ROOT_FOREIGN_BUILD",
]);

const BUILD_ORIGIN_FILE = ".build-origin.json";
const BUILD_PUBLISHED_FILE = ".build-published.json";

export class SiteCaptureHalt extends Error {
  constructor(
    public readonly code: string,
    detail: string,
  ) {
    super(`HALT: ${code}: ${detail}`);
    this.name = "SiteCaptureHalt";
  }
}

export interface RouteCapture {
  url_path: string;
  png: string;
  measured_json: string;
  png_sha256: string;
  width: number;
}

export interface CaptureManifest {
  _schema_version: "1.0.0";
  dist_root: string;
  build_id: string;
  routes: { url_path: string; captures: RouteCapture[] }[];
}

interface BuildRecord {
  build_id?: unknown;
  routes?: unknown;
}

const fail = (code: string, message: string): { error: { code: string; message: string } } => ({
  error: { code, message },
});

const readJson = (filePath: string): unknown => {
  try {
    return JSON.parse(readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
};

const readPublishedBuild = (projectPath: string): BuildRecord | null =>
  readJson(path.join(path.resolve(projectPath), BUILD_PUBLISHED_FILE)) as BuildRecord | null;

const hasAnyFile = (dir: string): boolean => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile()) return true;
    if (entry.isDirectory() && hasAnyFile(path.join(dir, entry.name))) return true;
  }
  return false;
};

// Verbatim port of dist-dir.js assertDistRoot: same check order, same codes,
// same message contents (received path plus expected identity).
export function assertSiteDistRoot(
  projectPath: string,
  distRoot: string,
): { distRoot: string } | { error: { code: string; message: string } } {
  const resolved = path.resolve(distRoot);
  if (!existsSync(resolved)) {
    return fail("DIST_ROOT_NOT_FOUND", resolved + " does not exist");
  }
  if (!statSync(resolved).isDirectory()) {
    return fail("DIST_ROOT_NOT_DIRECTORY", resolved + " is not a directory");
  }
  if (!hasAnyFile(resolved)) {
    return fail("DIST_ROOT_EMPTY", resolved + " contains no files");
  }

  const origin = readJson(path.join(resolved, BUILD_ORIGIN_FILE)) as BuildRecord | null;
  const published = readPublishedBuild(projectPath);
  const expected: unknown = published === null ? "no published build" : published.build_id;
  const actual: unknown = origin === null ? "no build record" : origin.build_id;
  if (expected === "no published build" || actual === "no build record" || expected !== actual) {
    return fail("DIST_ROOT_FOREIGN_BUILD", resolved + " expected build_id " + String(expected) + ", found " + String(actual));
  }
  return { distRoot: resolved };
}

// Route normalization: every published route becomes "/path" without a
// trailing slash ("/" itself keeps it), first occurrence wins.
export function readBuildOriginRoutes(distRoot: string): string[] {
  const recordPath = path.join(path.resolve(distRoot), BUILD_ORIGIN_FILE);
  const origin = readJson(recordPath) as BuildRecord | null;
  if (origin === null || !Array.isArray(origin.routes)) {
    throw new SiteCaptureHalt(
      "BUILD_ORIGIN_ROUTES_MISSING",
      `path=${recordPath}: routes not an array`,
    );
  }
  const routes: string[] = [];
  const seen = new Set<string>();
  for (const entry of origin.routes) {
    if (typeof entry !== "string" || entry === "") {
      throw new SiteCaptureHalt(
        "BUILD_ORIGIN_ROUTES_MISSING",
        `path=${recordPath}: route entries must be non-empty strings`,
      );
    }
    let route = entry.startsWith("/") ? entry : `/${entry}`;
    if (route.length > 1 && route.endsWith("/")) route = route.slice(0, -1);
    if (!seen.has(route)) {
      seen.add(route);
      routes.push(route);
    }
  }
  return routes;
}

// "/404.html" and "/404" both ship as dist/404.html; every other route is
// <path>/index.html. "/index.html" maps back to dist/index.html.
const pageDistFile = (urlPath: string): string =>
  urlPath.endsWith(".html")
    ? urlPath.slice(1)
    : urlPath === "/404"
      ? "404.html"
      : urlPath === "/"
        ? "index.html"
        : `${urlPath.slice(1)}/index.html`;

const captureSlug = (urlPath: string): string =>
  urlPath === "/"
    ? "home"
    : urlPath.slice(1).replace(/\.html$/, "").replace(/\//g, "-");

const sha256Bytes = (bytes: Buffer): string =>
  createHash("sha256").update(bytes).digest("hex");

// ---------------------------------------------------------------------------
// Review-evidence evals (same style as page-measure.mjs in-page expressions:
// each returns a JSON string parsed by evalOnPage). These run on a second tab
// at the same width; capturePage cannot take extra evals.
// ---------------------------------------------------------------------------

// Every rendered a[href]/button with its visible label and resolved href.
const EXPR_ACTION_INVENTORY = `JSON.stringify((() => {
  const label = (el) => (el.innerText || el.value || el.getAttribute('aria-label') || '')
    .replace(/\s+/g, ' ').trim().slice(0, 120);
  const items = [];
  for (const el of document.querySelectorAll('a[href], button')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    items.push({
      tag: el.tagName.toLowerCase(),
      label: label(el),
      href: el.tagName === 'A' ? el.href : null,
      type: el.tagName === 'BUTTON' ? (el.getAttribute('type') || 'submit') : null,
    });
  }
  return items;
})())`;

// Per section[data-section]: id, computed background-color, computed color,
// bounding rect top/height (top in document coordinates, scroll-independent).
const EXPR_SECTION_SURFACES = `JSON.stringify((() => {
  return [...document.querySelectorAll('section[data-section]')].map((s) => {
    const cs = getComputedStyle(s);
    const r = s.getBoundingClientRect();
    return {
      id: s.getAttribute('data-section'),
      background_color: cs.backgroundColor,
      color: cs.color,
      top: Math.round(r.top + window.scrollY),
      height: Math.round(r.height),
    };
  });
})())`;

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
  action_inventory: [],
  section_surfaces: [],
  stub: true,
});

// One opaque 1x1 PNG so hash bindings behave identically to real captures.
const STUB_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const measureRouteExtras = async (
  browser: IsolatedBrowser,
  url: string,
  width: number,
): Promise<{ action_inventory: unknown; section_surfaces: unknown }> => {
  const target = await openPage(browser, url);
  try {
    await setViewport(browser, target, width);
    const actionInventory = await evalOnPage(browser, target, EXPR_ACTION_INVENTORY);
    const sectionSurfaces = await evalOnPage(browser, target, EXPR_SECTION_SURFACES);
    return { action_inventory: actionInventory, section_surfaces: sectionSurfaces };
  } finally {
    await closePage(browser, target);
  }
};

/**
 * Serve distRoot (final built bytes, transform null), capture every published
 * route at SITE_REVIEW_WIDTHS, write capture-manifest.json into outDir and
 * return it. browser === null selects the deterministic stub path.
 */
export const captureFinishedSite = async (opts: {
  distRoot: string;
  projectPath: string;
  outDir: string;
  browser: IsolatedBrowser | null;
}): Promise<CaptureManifest> => {
  const check = assertSiteDistRoot(opts.projectPath, opts.distRoot);
  if ("error" in check) {
    throw new SiteCaptureHalt(check.error.code, check.error.message);
  }
  const distRoot = check.distRoot;
  const origin = readJson(path.join(distRoot, BUILD_ORIGIN_FILE)) as BuildRecord;
  const buildId = String(origin.build_id);
  const routes = readBuildOriginRoutes(distRoot);

  await mkdir(opts.outDir, { recursive: true });
  for (const urlPath of routes) {
    const file = path.join(distRoot, pageDistFile(urlPath));
    if (!existsSync(file)) {
      throw new SiteCaptureHalt(
        "ROUTE_FILE_MISSING",
        `url_path=${urlPath} file=${file}`,
      );
    }
  }

  const manifestRoutes: CaptureManifest["routes"] = [];

  if (opts.browser === null) {
    // SITE_REVIEW_CAPTURE_STUB: deterministic captures, no browser.
    for (const urlPath of routes) {
      const slug = captureSlug(urlPath);
      const captures: RouteCapture[] = [];
      for (const width of SITE_REVIEW_WIDTHS) {
        const png = `${slug}-${width}.png`;
        const measuredJson = `${slug}-${width}.json`;
        await writeFile(path.join(opts.outDir, png), STUB_PNG);
        await writeFile(
          path.join(opts.outDir, measuredJson),
          `${JSON.stringify(stubMeasuredJson(urlPath, width), null, 2)}\n`,
        );
        captures.push({
          url_path: urlPath,
          png,
          measured_json: measuredJson,
          png_sha256: sha256Bytes(STUB_PNG),
          width,
        });
      }
      manifestRoutes.push({ url_path: urlPath, captures });
    }
  } else {
    const browser = opts.browser;
    const server = await serveStatic(distRoot, null);
    try {
      for (const urlPath of routes) {
        const slug = captureSlug(urlPath);
        const captures: RouteCapture[] = [];
        for (const width of SITE_REVIEW_WIDTHS) {
          const png = `${slug}-${width}.png`;
          const measuredJson = `${slug}-${width}.json`;
          const pngPath = path.join(opts.outDir, png);
          const url = `${server.origin}${urlPath}`;
          // server.requests accumulates across the run: this capture's
          // failures are the delta since it started, minus the route itself
          // (a captured 404 page is not a failed subresource).
          const requestsBefore = server.requests.length;
          const serverFailed = (): string[] =>
            server.requests
              .slice(requestsBefore)
              .filter(
                (request) => request.status >= 400 && request.path !== urlPath,
              )
              .map((request) => request.path)
              .sort();
          const measured = await capturePage(browser, url, width, pngPath);
          const extras = await measureRouteExtras(browser, url, width);
          const merged = {
            ...measured,
            url_path: urlPath,
            width,
            action_inventory: extras.action_inventory,
            section_surfaces: extras.section_surfaces,
            failed_requests: [
              ...new Set([...measured.failed_requests, ...serverFailed()]),
            ].sort(),
          };
          await writeFile(
            path.join(opts.outDir, measuredJson),
            `${JSON.stringify(merged, null, 2)}\n`,
          );
          captures.push({
            url_path: urlPath,
            png,
            measured_json: measuredJson,
            png_sha256: sha256Bytes(await readFile(pngPath)),
            width,
          });
        }
        manifestRoutes.push({ url_path: urlPath, captures });
      }
    } finally {
      await server.close();
    }
  }

  const manifest: CaptureManifest = {
    _schema_version: CAPTURE_SCHEMA_VERSION,
    dist_root: distRoot,
    build_id: buildId,
    routes: manifestRoutes,
  };
  await writeJsonAtomic(
    path.join(opts.outDir, "capture-manifest.json"),
    manifest,
    {
      type: "object",
      required: ["_schema_version", "dist_root", "build_id", "routes"],
      properties: {
        _schema_version: { const: CAPTURE_SCHEMA_VERSION },
        dist_root: { type: "string", minLength: 1 },
        build_id: { type: "string", minLength: 1 },
        routes: { type: "array" },
      },
    },
  );
  return manifest;
};
