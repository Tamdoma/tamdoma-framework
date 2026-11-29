#!/usr/bin/env bun
/**
 * crawl-compare.ts -- crawl the EmDash site and compare against approved static.
 *
 * Usage:
 *   bun scripts/crawl-compare.ts --project <path> [--base-url <url>] [--resolve <host:443:ip>]
 *
 * Without --base-url the project's production build is started with
 * startProductionEmDash (localId emdash-src); with --base-url that origin
 * is crawled (with an optional curl-style --resolve pin). The approved side is served from
 * <project>/dist-static with a public/ fallback. Every .page-map.json route
 * is captured on both sides only through capturePage and compared only
 * through comparePages; images under /_image compare by the sha1 of the
 * original behind their href plus a check that the served image decodes.
 * The crawl is read-only: no setup, auth, or
 * mutating call, only GET fetches. Writes dist-emdash/ with route HTML in
 * the layout the carried slash policy implies (read once at crawl start
 * from src/emdash/static-build.json; a missing or malformed file is a hard
 * error): trailing_slash "always" writes <route>/index.html in directory
 * form, "never" and "ignore" write <route>.html in file form. Plus sitemap.xml,
 * robots.txt, one unknown URL as 404.html, .crawl-manifest.json
 * ([{route,status,location?,robots?}]), .build-origin.json ({site,base,format,trailing_slash,built_root,build_id,built_at,routes})
 * carrying the same policy, a
 * matching <project>/.build-published.json pointer, and
 * .compare-report.json ({version,routes,issues}). Member routes from
 * page-entry-map.json the .page-map.json capture never visited
 * (conversion additions like the offer) are fetched with redirect manual
 * as inventory: a manifest row only, no files — the page-map gate's
 * parity snapshot contract (.page-map.json routes ↔ dist-emdash html)
 * means conversion-added html can never live in dist-emdash, and the
 * sitemap gate's phantom-member fallback covers the route's sitemap
 * expectation. Collection sitemaps
 * /sitemap-<slug>.xml for every seed/seed.json collection and every
 * approved redirect source from src/emdash/redirect-sources.json
 * (via seed|worker only) are fetched with redirect manual and recorded
 * in the manifest without files. Each distinct absolute og:image or
 * twitter:image URL whose host matches the approved static origin
 * (dist-static/.build-origin.json site) is fetched back from the crawled
 * runtime — never the tag's own host — and its bytes land in dist-emdash
 * at the URL pathname, so the tree hash and the sitemap-shape social check
 * see the served image. A fetch that fails, answers non-ok, or whose body
 * sharp cannot decode stops the crawl with SOCIAL_IMAGE_FETCH_FAILED.
 *
 * Failure codes: USAGE, CRAWL_INPUT_MISSING, CRAWL_FETCH_FAILED,
 * APPROVED_BUILD_MISSING, TEXT_NOT_ON_STATIC, COMPARE_MISMATCH,
 * SOCIAL_IMAGE_FETCH_FAILED.
 * Anything else is CRAWL_COMPARE_FAILED. After writing dist-emdash/ plus
 * .compare-report.json, exits 1 naming the first route+aspect with
 * TEXT_NOT_ON_STATIC when any such issue exists, else 1 with
 * COMPARE_MISMATCH when any mismatch exists, else 0.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { parse } from "node-html-parser";
import sharp from "sharp";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { startProductionEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import { capturePage, comparePages, type CompareIssue } from "./lib/compare";
import { readBuildOrigin } from "./lib/convert-shared";
import { recordStep } from "./lib/step-record";
import { defaultSpawn, makePinnedFetch } from "./verify-go-live";

const UNKNOWN_ROUTE = "/__emdash-unknown-404-probe";

class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

interface Args {
  project: string;
  baseUrl: string | null;
  resolve: string | null;
}

interface PageMapEntry {
  route: string;
}

interface ManifestEntry {
  route: string;
  status: number;
  location?: string;
  robots?: string;
}

interface RouteReport {
  route: string;
  statusEmdash: number;
  statusApproved: number;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { project: "", baseUrl: null, resolve: null };
  const take = (flag: string, i: number): string => {
    const next = argv[i + 1] as string | undefined;
    if (next === undefined || next.startsWith("--")) throw new CodedError("USAGE", "missing value for " + flag);
    return next;
  };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    if (flag === "--project") { args.project = take(flag, i); i++; }
    else if (flag === "--base-url") { args.baseUrl = take(flag, i); i++; }
    else if (flag === "--resolve") { args.resolve = take(flag, i); i++; }
    else if (flag.startsWith("--project=")) args.project = flag.slice("--project=".length);
    else if (flag.startsWith("--base-url=")) args.baseUrl = flag.slice("--base-url=".length);
    else if (flag.startsWith("--resolve=")) args.resolve = flag.slice("--resolve=".length);
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
  }
  if (args.project === "") throw new CodedError("USAGE", "required: --project <path>");
  if (args.resolve !== null && args.baseUrl === null) throw new CodedError("USAGE", "--resolve requires --base-url");
  return { project: path.resolve(args.project), baseUrl: args.baseUrl, resolve: args.resolve };
}

function freePort(): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (address === null || typeof address === "string") {
        probe.close(() => reject(new Error("freePort: listen(0) returned no port")));
        return;
      }
      const port: number = address.port;
      probe.close(() => resolve(port));
    });
  });
}

function installingResolve(pin: string): () => void {
  const parts = pin.split(":");
  if (parts.length !== 3 || parts[0] === "" || parts[2] === "") throw new CodedError("USAGE", "bad --resolve (want host:443:ip): " + JSON.stringify(pin));
  const host = parts[0] as string;
  const ip = parts[2] as string;
  const original = globalThis.fetch;
  globalThis.fetch = makePinnedFetch(host, ip, defaultSpawn, original);
  return () => { globalThis.fetch = original; };
}

function contentType(abs: string): string {
  const lower = abs.toLowerCase();
  if (lower.endsWith(".html")) return "text/html; charset=utf-8";
  if (lower.endsWith(".xml")) return "application/xml; charset=utf-8";
  if (lower.endsWith(".txt")) return "text/plain; charset=utf-8";
  if (lower.endsWith(".css")) return "text/css; charset=utf-8";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  return "application/octet-stream";
}

function serveApproved(staticDir: string, publicDir: string): { origin: string; stop: () => void } {
  const server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: (req: Request): Response => {
      const pathname = new URL(req.url).pathname;
      const candidates: string[] = [];
      if (pathname === "/") {
        candidates.push(path.join(staticDir, "index.html"));
      } else {
        const rel = pathname.replace(/^\//, "");
        candidates.push(path.join(staticDir, rel + ".html"));
        candidates.push(path.join(staticDir, rel, "index.html"));
        candidates.push(path.join(staticDir, rel));
        candidates.push(path.join(publicDir, rel));
      }
      for (const abs of candidates) {
        try {
          const data = readFileSync(abs);
          // /404 carries the static host's error document: body served with a
          // 404 status, matching how EmDash answers its own /404 route.
          const status = pathname === "/404" ? 404 : 200;
          return new Response(new Uint8Array(data), { status, headers: { "content-type": contentType(abs) } });
        } catch {
          // try next
        }
      }
      return new Response("not found", { status: 404 });
    },
  });
  return { origin: "http://127.0.0.1:" + String(server.port), stop: () => server.stop(true) };
}

function fileForRoute(route: string, trailingSlash: string): string {
  if (route === "/") return "index.html";
  const rel = route.replace(/^\//, "").replace(/\/$/, "");
  return trailingSlash === "always" ? rel + "/index.html" : rel + ".html";
}

// The carried slash policy is the converter's contract in
// src/emdash/static-build.json, written by write-profile on every
// conversion; a missing or malformed file fails the crawl naming the file
// (the design's missing-file-fails rule at the crawl boundary). "always",
// "never" and "ignore" all carry: "ignore" is Astro's schema default and
// lays out in file form here, since the uniform runtime policy for an
// ignore build is slashless.
function readTrailingSlashPolicy(projectPath: string): string {
  const policyPath = path.join(projectPath, "src", "emdash", "static-build.json");
  if (!existsSync(policyPath)) throw new CodedError("CRAWL_INPUT_MISSING", "missing " + policyPath);
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(policyPath, "utf8"));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CodedError("CRAWL_COMPARE_FAILED", "malformed " + policyPath + ": " + message);
  }
  if (!isRecord(parsed)) throw new CodedError("CRAWL_COMPARE_FAILED", "malformed " + policyPath + ": not an object");
  const trailingSlash = parsed["trailing_slash"];
  if (trailingSlash !== "always" && trailingSlash !== "never" && trailingSlash !== "ignore") {
    throw new CodedError("CRAWL_COMPARE_FAILED", "malformed " + policyPath + ": trailing_slash " + JSON.stringify(trailingSlash));
  }
  return trailingSlash;
}

async function fetchManual(url: string): Promise<{ status: number; location: string | null; text: string }> {
  let res: Response;
  try {
    res = await fetch(url, { redirect: "manual" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new CodedError("CRAWL_FETCH_FAILED", "GET " + JSON.stringify(url) + ": " + message);
  }
  const text = await res.text();
  return { status: res.status, location: res.headers.get("location"), text };
}

// The first robots meta's content, or undefined when no robots meta exists.
function robotsMetaContent(html: string): string | undefined {
  for (const meta of parse(html).querySelectorAll("meta")) {
    if ((meta.getAttribute("name") ?? "").toLowerCase() !== "robots") continue;
    const content = meta.getAttribute("content");
    return content === undefined ? undefined : content.trim();
  }
  return undefined;
}

// Bounded manual redirect walk for inventory robots extraction: starting
// from the bare route's first location, resolve each hop against the URL
// that produced it, end on any cross-origin (or unparseable) location or at
// five hops, and answer the first 2xx html response's body. Anything else —
// a non-2xx final answer, a non-html 2xx, a chain that never reaches a 2xx —
// is absent evidence.
async function followRobotsChain(fetchedUrl: string, firstLocation: string): Promise<string | null> {
  const chainOrigin = new URL(fetchedUrl).origin;
  let location: string | null = firstLocation;
  let base = fetchedUrl;
  for (let hop = 0; hop < 5 && location !== null; hop++) {
    let next: URL;
    try { next = new URL(location, base); } catch { return null; }
    if (next.origin !== chainOrigin) return null;
    let res: Response;
    try {
      res = await fetch(next.href, { redirect: "manual" });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw new CodedError("CRAWL_FETCH_FAILED", "GET " + JSON.stringify(next.href) + ": " + message);
    }
    const text = await res.text();
    if (res.status >= 200 && res.status < 300) {
      return (res.headers.get("content-type") ?? "").toLowerCase().includes("text/html") ? text : null;
    }
    base = next.href;
    location = res.headers.get("location");
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function redirectSources(projectPath: string): string[] {
  const sourcesPath = path.join(projectPath, "src", "emdash", "redirect-sources.json");
  if (!existsSync(sourcesPath)) throw new CodedError("CRAWL_INPUT_MISSING", "missing " + sourcesPath);
  const parsed = JSON.parse(readFileSync(sourcesPath, "utf8")) as unknown;
  if (!isRecord(parsed) || parsed["version"] !== 1 || !Array.isArray(parsed["sources"])) {
    throw new CodedError("CRAWL_COMPARE_FAILED", "bad redirect-sources shape in " + sourcesPath);
  }
  const sources = new Set<string>();
  for (const row of parsed["sources"] as unknown[]) {
    if (!isRecord(row) || typeof row["source"] !== "string") continue;
    const via = row["via"];
    if (via !== "seed" && via !== "worker") continue;
    sources.add(row["source"] as string);
  }
  return [...sources].sort();
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const projectPath = args.project;
  const pageMapPath = path.join(projectPath, ".page-map.json");
  const setupSeedPath = path.join(projectPath, "seed", "seed.json");
  const staticDir = path.join(projectPath, "dist-static");
  const publicDir = path.join(projectPath, "public");
  if (!existsSync(pageMapPath)) throw new CodedError("CRAWL_INPUT_MISSING", "missing " + pageMapPath);
  if (!existsSync(setupSeedPath)) throw new CodedError("CRAWL_INPUT_MISSING", "missing " + setupSeedPath);
  if (!existsSync(staticDir)) throw new CodedError("APPROVED_BUILD_MISSING", "missing " + staticDir);
  const trailingSlash = readTrailingSlashPolicy(projectPath);

  const pageMap = JSON.parse(readFileSync(pageMapPath, "utf8")) as PageMapEntry[];
  const setupSeed = JSON.parse(readFileSync(setupSeedPath, "utf8")) as { collections: Array<{ slug: string }> };
  const collectionSlugs: string[] = Array.isArray(setupSeed.collections) ? setupSeed.collections.map((c) => c.slug).filter((s): s is string => typeof s === "string") : [];

  const restoreFetch = args.resolve !== null ? installingResolve(args.resolve) : null;
  let stopLocal: (() => Promise<void>) | null = null;
  try {
    let origin: string;
    if (args.baseUrl !== null) {
      origin = args.baseUrl.replace(/\/$/, "");
    } else {
      const port = await freePort();
      const server = await startProductionEmDash({ projectPath, port, localId: "emdash-src" });
      stopLocal = server.stop;
      origin = server.origin;
    }

    const approved = serveApproved(staticDir, publicDir);
    try {
      const outDir = path.join(projectPath, "dist-emdash");
      await mkdir(outDir, { recursive: true });
      const manifest: ManifestEntry[] = [];
      const routeReports: RouteReport[] = [];
      const issues: CompareIssue[] = [];
      // Same-site social image URLs: absolute http(s) tag contents whose host
      // is the approved static origin's. Null or unparseable origin means
      // nothing counts as same-site.
      const approvedSite = readBuildOrigin(staticDir);
      let approvedHost: string | null = null;
      if (approvedSite !== null) {
        try { approvedHost = new URL(approvedSite).host; } catch { approvedHost = null; }
      }
      const socialImages = new Map<string, string>();
      const capturedRoutes = new Set<string>();

      for (const entry of pageMap) {
        const route = entry.route;
        if (typeof route !== "string" || !route.startsWith("/")) continue;
        capturedRoutes.add(route);
        let emdash = await capturePage(new URL(origin + route));
        let approvedPage = await capturePage(new URL(approved.origin + route));
        // File-layout policies ("never", "ignore") write <route>.html, and a
        // static host serving the ignore build's own tree may answer the
        // bare route non-200 while the file form serves the page. Retry the
        // file form as a pair and adopt it only when the crawled side
        // answers 200 there: a runtime answering the file form non-200 too
        // (the real /404 never upgrades) keeps its original pair, so real
        // 404 pages still compare as 404.
        if (route !== "/" && trailingSlash !== "always" && emdash.status !== 200) {
          const fileForm = route + ".html";
          const emdashFile = await capturePage(new URL(origin + fileForm));
          if (emdashFile.status === 200) {
            emdashFile.route = route;
            emdash = emdashFile;
            approvedPage = await capturePage(new URL(approved.origin + fileForm));
            approvedPage.route = route;
          }
        }
        issues.push(...comparePages(emdash, approvedPage));
        routeReports.push({ route, statusEmdash: emdash.status, statusApproved: approvedPage.status });
        manifest.push({ route, status: emdash.status });
        const rel = fileForRoute(route, trailingSlash);
        const abs = path.join(outDir, rel);
        await mkdir(path.dirname(abs), { recursive: true });
        await writeFile(abs, emdash.html);
        if (approvedHost !== null && emdash.status >= 200 && emdash.status < 300) {
          const head = parse(emdash.html).querySelector("head");
          if (head !== null) {
            for (const meta of head.querySelectorAll("meta")) {
              const key = meta.getAttribute("property") ?? meta.getAttribute("name");
              if (key !== "og:image" && key !== "twitter:image") continue;
              const content = meta.getAttribute("content");
              if (content === undefined) continue;
              let parsed: URL;
              try { parsed = new URL(content); } catch { continue; }
              if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || parsed.host !== approvedHost) continue;
              if (!socialImages.has(parsed.pathname)) socialImages.set(parsed.pathname, parsed.href);
            }
          }
        }
      }

      // page-entry-map.json is a fill artifact naming every conversion
      // route, including conversion additions with no static counterpart
      // (the offer); absent in some conversion shapes, treated as empty.
      // Member routes the .page-map.json capture never visited are fetched
      // as inventory: a manifest row only, no dist-emdash write — the
      // page-map gate's parity snapshot contract means conversion-added
      // html can never live in dist-emdash, and the sitemap gate's
      // phantom-member fallback covers the route's sitemap expectation.
      // No compare row and no approved-side fetch: no approved static
      // counterpart exists for them.
      const entryMapPath = path.join(projectPath, "page-entry-map.json");
      const entryRoutes: string[] = [];
      if (existsSync(entryMapPath)) {
        try {
          const parsedEntryMap = JSON.parse(readFileSync(entryMapPath, "utf8")) as unknown;
          if (Array.isArray(parsedEntryMap)) {
            for (const row of parsedEntryMap) {
              if (isRecord(row) && typeof row["route"] === "string") entryRoutes.push(row["route"]);
            }
          }
        } catch {
          // A malformed fill artifact yields no inventory input; the
          // sitemap gate's input validation is where malformed maps fail.
        }
      }
      for (const route of new Set(entryRoutes)) {
        if (!route.startsWith("/") || capturedRoutes.has(route)) continue;
        capturedRoutes.add(route);
        const fetched = await fetchManual(origin + route);
        const inventoryRow: ManifestEntry = { route, status: fetched.status };
        if (fetched.location !== null) inventoryRow.location = fetched.location;
        // The row's identity is the runtime's answer to the bare route; the
        // robots evidence belongs to the final HTML page the carried slash
        // policy selects, which is what a crawler indexes. A direct 2xx
        // answers from its own body; a redirect is walked manually to the
        // first 2xx html. For a member whose html never enters the parity
        // snapshot this row is the only runtime indexability evidence the
        // sitemap gate can use. Absent meta means no robots key — absent
        // evidence keeps the indexable default.
        let robotsSource: string | null = null;
        if (fetched.status >= 200 && fetched.status < 300) {
          robotsSource = fetched.text;
        } else if (fetched.location !== null) {
          robotsSource = await followRobotsChain(origin + route, fetched.location);
        }
        if (robotsSource !== null) {
          const robotsContent = robotsMetaContent(robotsSource);
          if (robotsContent !== undefined) inventoryRow.robots = robotsContent;
        }
        manifest.push(inventoryRow);
      }

      // Refetch each same-site social image from the crawled runtime (the
      // tag's own host is production and unreachable by design) and save the
      // bytes under the URL pathname inside dist-emdash before the build
      // record lands, so the tree hash and the gate see the files.
      for (const [pathname, tagUrl] of socialImages) {
        let res: Response;
        try {
          res = await fetch(origin + pathname);
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error);
          throw new CodedError("SOCIAL_IMAGE_FETCH_FAILED", tagUrl + ": " + message);
        }
        const body = Buffer.from(await res.arrayBuffer());
        let decodes = false;
        if (res.ok) {
          try { await sharp(body).metadata(); decodes = true; } catch { decodes = false; }
        }
        if (!res.ok || !decodes) {
          throw new CodedError("SOCIAL_IMAGE_FETCH_FAILED", tagUrl);
        }
        const imagePath = path.join(outDir, pathname);
        await mkdir(path.dirname(imagePath), { recursive: true });
        await writeFile(imagePath, body);
      }

      for (const asset of ["/sitemap.xml", "/robots.txt"]) {
        const fetched = await fetchManual(origin + asset);
        manifest.push({ route: asset, status: fetched.status });
        if (fetched.status >= 200 && fetched.status < 300) {
          await writeFile(path.join(outDir, asset.replace(/^\//, "")), fetched.text);
        }
      }

      for (const slug of collectionSlugs) {
        const route = "/sitemap-" + slug + ".xml";
        const fetched = await fetchManual(origin + route);
        manifest.push({ route, status: fetched.status });
      }

      for (const source of redirectSources(projectPath)) {
        const fetched = await fetchManual(origin + source);
        const record: ManifestEntry = { route: source, status: fetched.status };
        if (fetched.location !== null) record.location = fetched.location;
        manifest.push(record);
      }

      const unknown = await fetchManual(origin + UNKNOWN_ROUTE);
      manifest.push({ route: UNKNOWN_ROUTE, status: unknown.status });
      // dist-emdash/404.html is exactly what the serve answered for the
      // unknown-path probe — the site's real 404 page. A runtime that
      // answers plain text ships those bytes here and fails the gates.
      await writeFile(path.join(outDir, "404.html"), unknown.text);

      manifest.sort((a, b) => (a.route < b.route ? -1 : a.route > b.route ? 1 : 0));
      routeReports.sort((a, b) => (a.route < b.route ? -1 : a.route > b.route ? 1 : 0));
      issues.sort((a, b) => (a.route < b.route ? -1 : a.route > b.route ? 1 : a.aspect < b.aspect ? -1 : a.aspect > b.aspect ? 1 : 0));
      await writeFile(path.join(outDir, ".crawl-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
      await writeFile(path.join(outDir, ".compare-report.json"), JSON.stringify({ version: 1, routes: routeReports, issues }, null, 2) + "\n");
      // Hash the crawled tree before the record file lands inside it; the
      // record+pointer pair mirrors the build-origin integration contract.
      const buildId = await treeHash(outDir, []);
      const record = {
        site: origin,
        base: "/",
        // The record carries the same policy the layout write read: under
        // "always" the tree is <route>/index.html (directory), under "never"
        // and "ignore" <route>.html (file), trailing_slash verbatim.
        format: trailingSlash === "always" ? "directory" : "file",
        trailing_slash: trailingSlash,
        built_root: outDir,
        build_id: buildId,
        built_at: new Date().toISOString(),
        routes: routeReports.map((report) => report.route).sort(),
      };
      const recordBytes = JSON.stringify(record) + "\n";
      writeFileSync(path.join(outDir, ".build-origin.json"), recordBytes);
      writeFileSync(path.join(projectPath, ".build-published.json"), recordBytes);

      const firstText = issues.find((item) => item.code === "TEXT_NOT_ON_STATIC");
      if (firstText !== undefined) {
        throw new CodedError("TEXT_NOT_ON_STATIC", "route " + JSON.stringify(firstText.route) + " aspect " + JSON.stringify(firstText.aspect) + ": " + firstText.detail);
      }
      const firstMismatch = issues.find((item) => item.code === "COMPARE_MISMATCH");
      if (firstMismatch !== undefined) {
        throw new CodedError("COMPARE_MISMATCH", "route " + JSON.stringify(firstMismatch.route) + " aspect " + JSON.stringify(firstMismatch.aspect) + ": " + firstMismatch.detail);
      }
      console.log("crawl-compare: ok routes=" + String(routeReports.length) + " issues=0");
    } finally {
      approved.stop();
    }
  } finally {
    if (restoreFetch !== null) restoreFetch();
    if (stopLocal !== null) await stopLocal();
  }
}

try {
  await recordStep("crawl-compare", main);
} catch (error: unknown) {
  if (error instanceof CodedError) {
    console.error(error.message);
    process.exit(error.code === "USAGE" ? 2 : 1);
  }
  console.error("CRAWL_COMPARE_FAILED: " + (error instanceof Error ? error.message : String(error)));
  process.exit(1);
}
