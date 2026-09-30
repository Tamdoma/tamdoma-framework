/**
 * unchanged-output.ts — gate that proves running offers are untouched (plan D11, AC7).
 *
 * buildAtCommit builds a commit in a throwaway git worktree with the same
 * `bun install --frozen-lockfile` and `bun run build` every build uses.
 * captureSite serves a dist dir (or takes a base URL) and loads each route in
 * headless Chromium at 390px and 1440px, recording the URL and sha256 of every
 * response loaded at network level — which covers srcset picks, fonts and
 * files fetched by scripts. HTML normalization replaces each loaded-URL
 * reference with `sha256:<digest>` and nothing else.
 * compareSites passes only when every non-declared route and asset matches;
 * only reserved routes, files under reserved folders, declared sitemap_urls
 * and declared form_entries may differ. Routes the live capture has but the
 * candidate build does not emit are listed as notBuilt (request-time routes
 * on an EmDash hub), never failed — except when the candidate capture comes
 * from a closed dist route set, where a dropped live route is a real deletion.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

// Bound at module load so test stubs installed later never see these spawns.
// See learnings/history/2026-09-18-real-subprocess-spawn-capture.md.
const realSpawn = Bun.spawn;
const realRmSync = rmSync; // fs rm cannot be stubbed by wrangler test stubs; aliased for symmetry with realSpawn

export type DeclaredAdditions = {
  routes: string[];
  folders: string[];
  sitemapUrls: string[];
  formEntries: string[];
};

export type CapturedResponse = {
  url: string;
  sha256: string;
};

export type RouteCapture = {
  htmlNormalized: string;
  responses: CapturedResponse[];
  formActions: string[];
};

export type SiteCapture = {
  routes: Record<string, RouteCapture>;
  sitemaps: Record<string, string[]>;
  closedRouteSet: boolean;
};

export type GateDiffKind = "html" | "asset" | "missing" | "undeclared";

export type GateDiff = {
  route: string;
  kind: GateDiffKind;
  detail: string;
};

export type GateResult = {
  pass: boolean;
  routesCompared: number;
  notBuilt: string[];
  diffs: GateDiff[];
};

type CaptureSource = { distDir: string } | { baseUrl: string; routes: string[] };

const WIDTHS = [390, 1440];
const VIEWPORT_HEIGHT = 900;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const normalizeRoute = (route: string): string => {
  const withSlash = route.startsWith("/") ? route : `/${route}`;
  return withSlash.length > 1 && withSlash.endsWith("/") ? withSlash.slice(0, -1) : withSlash;
};

const sha256Hex = (body: Buffer): string => createHash("sha256").update(body).digest("hex");

export const serveDistDir = (distDir: string): Promise<{ url: string; close: () => void }> => {
  const root = path.resolve(distDir);
  const candidates = (pathname: string): string[] => {
    const clean = pathname === "/" ? "/index.html" : pathname.replace(/\/+$/, "");
    const direct = path.join(root, clean.replace(/^\/+/, ""));
    if (path.extname(clean)) return [direct];
    return [direct, `${direct}.html`, path.join(direct, "index.html")];
  };
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname);
    const file = candidates(pathname).find((f) => f.startsWith(root + path.sep) && existsSync(f) && statSync(f).isFile());
    if (!file) {
      res.writeHead(404).end("Not found");
      return;
    }
    res
      .writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream" })
      .end(readFileSync(file));
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ url: `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`, close: () => server.close() });
    });
  });
};

export const discoverDistRoutes = (distDir: string): string[] => {
  const root = path.resolve(distDir);
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });
  return walk(root)
    .filter((f) => f.endsWith(".html"))
    .map((f) => {
      const rel = `/${path.relative(root, f).split(path.sep).join("/")}`;
      if (rel === "/index.html") return "/";
      if (rel.endsWith("/index.html")) return rel.slice(0, -"/index.html".length);
      return rel.slice(0, -".html".length);
    })
    .sort();
};

const parseSitemapLocs = (xml: string): string[] =>
  [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => {
    try {
      const u = new URL(m[1]);
      return u.pathname + u.search;
    } catch {
      return m[1];
    }
  });

const sitemapsFromDist = (distDir: string): Record<string, string[]> => {
  const root = path.resolve(distDir);
  const out: Record<string, string[]> = {};
  for (const entry of readdirSync(root)) {
    if (!/^sitemap[^/]*\.xml$/.test(entry)) continue;
    out[`/${entry}`] = parseSitemapLocs(readFileSync(path.join(root, entry), "utf8"));
  }
  return out;
};

const fetchText = async (url: string): Promise<string | null> => {
  try {
    const res = await fetch(url);
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
};

const sitemapsFromBaseUrl = async (baseUrl: string): Promise<Record<string, string[]>> => {
  const out: Record<string, string[]> = {};
  const visited = new Set<string>();
  const queue = ["/sitemap.xml", "/sitemap-index.xml"];
  while (queue.length) {
    const p = queue.shift() as string;
    if (visited.has(p)) continue;
    visited.add(p);
    const xml = await fetchText(baseUrl + p);
    if (xml === null) continue;
    const locs = parseSitemapLocs(xml);
    out[p] = locs;
    for (const loc of locs) if (/^\/sitemap[^/]*\.xml$/.test(loc)) queue.push(loc);
  }
  return out;
};

type Chromium = Awaited<ReturnType<(typeof import("@playwright/test"))["chromium"]["launch"]>>;
type Page = Awaited<ReturnType<Chromium["newPage"]>>;

const FORM_ACTION_RE = /<form\b[^>]*?\baction=["']([^"']+)["']/gi;

const captureRoute = async (page: Page, url: string): Promise<RouteCapture> => {
  const responses: CapturedResponse[] = [];
  const seen = new Set<string>();
  const documentUrls = new Set<string>();
  const pending: Promise<void>[] = [];
  const onResponse = (res: { url: () => string; request: () => { resourceType: () => string }; body: () => Promise<Buffer> }): void => {
    if (res.request().resourceType() === "document") documentUrls.add(res.url());
    pending.push(
      res
        .body()
        .then((body) => {
          const key = `${res.url()}\n${sha256Hex(body)}`;
          if (!seen.has(key)) {
            seen.add(key);
            responses.push({ url: res.url(), sha256: sha256Hex(body) });
          }
        })
        .catch(() => undefined),
    );
  };
  page.on("response", onResponse);

  let html = "";
  try {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: VIEWPORT_HEIGHT });
      const nav = await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
      if (width === WIDTHS[0] && nav) html = await nav.text();
    }
  } finally {
    page.removeListener("response", onResponse);
  }
  await Promise.all(pending);

  const loadedRefs: Array<{ needle: string; replacement: string }> = [];
  for (const r of responses) {
    if (documentUrls.has(r.url)) continue;
    const u = new URL(r.url);
    loadedRefs.push({ needle: r.url, replacement: `sha256:${r.sha256}` });
    const localRef = u.pathname + u.search;
    if (localRef !== r.url) loadedRefs.push({ needle: localRef, replacement: `sha256:${r.sha256}` });
  }
  loadedRefs.sort((a, b) => b.needle.length - a.needle.length);
  let htmlNormalized = html;
  for (const { needle, replacement } of loadedRefs) htmlNormalized = htmlNormalized.split(needle).join(replacement);

  return {
    htmlNormalized,
    responses,
    formActions: [...html.matchAll(FORM_ACTION_RE)].map((m) => m[1]).sort(),
  };
};

export const captureSite = async (source: CaptureSource): Promise<SiteCapture> => {
  const distMode = "distDir" in source;
  let baseUrl: string;
  let routes: string[];
  let sitemaps: Record<string, string[]>;
  let close: () => void = () => undefined;
  if (distMode) {
    const distDir = path.resolve(source.distDir);
    routes = discoverDistRoutes(distDir);
    sitemaps = sitemapsFromDist(distDir);
    const served = await serveDistDir(distDir);
    baseUrl = served.url;
    close = served.close;
  } else {
    baseUrl = source.baseUrl.replace(/\/+$/, "");
    routes = source.routes.map(normalizeRoute);
    sitemaps = await sitemapsFromBaseUrl(baseUrl);
  }

  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const captured: Record<string, RouteCapture> = {};
    for (const route of routes) {
      captured[route] = await captureRoute(page, `${baseUrl}${route === "/" ? "/" : route}`);
    }
    await context.close();
    return { routes: captured, sitemaps, closedRouteSet: distMode };
  } finally {
    await browser.close();
    close();
  }
};

const folderUrlPrefixes = (folders: string[]): string[] =>
  folders
    .map((f) => f.replace(/^\/+/, ""))
    .map((f) => (f.startsWith("public/") ? f.slice("public/".length) : f))
    .filter((f) => f.length > 0)
    .map((f) => `/${f.replace(/\/+$/, "")}/`);

const urlKey = (url: string): string => {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
};

const isAllowedAsset = (key: string, folderPrefixes: string[], routePrefixes: string[]): boolean =>
  folderPrefixes.some((p) => key.startsWith(p)) || routePrefixes.some((p) => key === p.slice(0, -1) || key.startsWith(p));

export const compareSites = (live: SiteCapture, candidate: SiteCapture, declared: DeclaredAdditions): GateResult => {
  const declaredRoutes = new Set(declared.routes.map(normalizeRoute));
  const declaredSitemapUrls = new Set(declared.sitemapUrls.map(normalizeRoute));
  const folderPrefixes = folderUrlPrefixes(declared.folders);
  const routePrefixes = [...declaredRoutes].map((r) => `${r === "/" ? "" : r}/`);
  const diffs: GateDiff[] = [];
  const notBuilt: string[] = [];
  let routesCompared = 0;

  const allRoutes = [...new Set([...Object.keys(live.routes), ...Object.keys(candidate.routes)])].sort();
  for (const route of allRoutes) {
    const l = live.routes[route];
    const c = candidate.routes[route];
    if (declaredRoutes.has(route)) continue;
    if (l && !c) {
      if (live.closedRouteSet) diffs.push({ route, kind: "missing", detail: "route built at live commit but absent from candidate build" });
      else notBuilt.push(route);
      continue;
    }
    if (!l && c) {
      diffs.push({ route, kind: "undeclared", detail: "route built in candidate but not present live and not a declared route" });
      continue;
    }
    if (!l || !c) continue;
    routesCompared += 1;

    const nonDoc = (r: CapturedResponse): boolean => {
      try {
        return normalizeRoute(new URL(r.url).pathname) !== route;
      } catch {
        return true;
      }
    };
    const liveAssets = l.responses.filter(nonDoc);
    const candidateAssets = c.responses.filter(nonDoc);

    for (const r of liveAssets) {
      if (candidateAssets.some((o) => o.sha256 === r.sha256)) continue;
      const key = urlKey(r.url);
      if (isAllowedAsset(key, folderPrefixes, routePrefixes)) continue;
      if (candidateAssets.some((o) => urlKey(o.url) === key)) {
        diffs.push({ route, kind: "asset", detail: `response bytes changed at ${key} (sha256:${r.sha256.slice(0, 12)})` });
      } else {
        diffs.push({ route, kind: "missing", detail: `loaded response ${key} (sha256:${r.sha256.slice(0, 12)}) absent from candidate` });
      }
    }
    for (const r of candidateAssets) {
      if (liveAssets.some((o) => o.sha256 === r.sha256)) continue;
      const key = urlKey(r.url);
      if (liveAssets.some((o) => urlKey(o.url) === key)) continue;
      if (isAllowedAsset(key, folderPrefixes, routePrefixes)) continue;
      diffs.push({ route, kind: "undeclared", detail: `new loaded response ${key} (sha256:${r.sha256.slice(0, 12)}) not under a declared folder` });
    }

    if (l.htmlNormalized !== c.htmlNormalized) {
      diffs.push({ route, kind: "html", detail: "normalized markup differs" });
    }

    const declaredFormHit = (action: string): boolean => declared.formEntries.some((e) => action.includes(e));
    const routeDeclaresForm = c.formActions.some(declaredFormHit);
    for (const action of c.formActions) {
      if (l.formActions.includes(action) || declaredFormHit(action)) continue;
      diffs.push({ route, kind: "undeclared", detail: `form action ${action} not in declared form_entries` });
    }
    for (const action of l.formActions) {
      if (!c.formActions.includes(action) && !routeDeclaresForm) {
        diffs.push({ route, kind: "missing", detail: `form action ${action} removed` });
      }
    }
  }

  const allSitemaps = [...new Set([...Object.keys(live.sitemaps), ...Object.keys(candidate.sitemaps)])].sort();
  for (const file of allSitemaps) {
    const liveLocs = live.sitemaps[file] ?? [];
    const candidateLocs = candidate.sitemaps[file] ?? [];
    for (const loc of liveLocs) {
      if (!candidateLocs.includes(loc)) diffs.push({ route: file, kind: "missing", detail: `sitemap loc ${loc} dropped` });
    }
    for (const loc of candidateLocs) {
      if (liveLocs.includes(loc)) continue;
      if (declaredSitemapUrls.has(normalizeRoute(loc))) continue;
      diffs.push({ route: file, kind: "undeclared", detail: `sitemap loc ${loc} not in declared sitemap_urls` });
    }
  }

  return { pass: diffs.length === 0, routesCompared, notBuilt, diffs };
};

const runSpawn = async (cmd: string[], cwd?: string): Promise<string> => {
  const proc = realSpawn({ cmd, cwd, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exitCode !== 0) {
    throw new Error(`command failed (${exitCode}): ${cmd.join(" ")}\n${stderr}`);
  }
  return stdout;
};

export const buildAtCommit = async (repoRoot: string, sha: string): Promise<string> => {
  const parent = mkdtempSync(path.join(os.tmpdir(), "unchanged-output-"));
  const worktree = path.join(parent, "worktree");
  await runSpawn(["git", "-C", repoRoot, "worktree", "add", "--detach", worktree, sha]);
  await runSpawn(["bun", "install", "--frozen-lockfile"], worktree);
  await runSpawn(["bun", "run", "build"], worktree);
  return path.join(worktree, "dist");
};

export const discardBuildTree = async (distDir: string): Promise<void> => {
  const worktree = path.basename(distDir) === "dist" ? path.dirname(distDir) : distDir;
  const commonDir = (await runSpawn(["git", "-C", worktree, "rev-parse", "--path-format=absolute", "--git-common-dir"])).trim();
  await runSpawn(["git", "-C", path.dirname(commonDir), "worktree", "remove", "--force", worktree]);
  realRmSync(path.dirname(worktree), { recursive: true, force: true });
};
