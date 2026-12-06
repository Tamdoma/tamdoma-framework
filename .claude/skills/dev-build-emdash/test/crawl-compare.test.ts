import { afterAll, afterEach, expect, test } from "bun:test";
import { chmod, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture, freePort, stampJsonLd } from "./helpers/index";
import { treeHashSync } from "../../_shared/libraries/tree-hash";
import { startProductionEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import { DEV_BOOT_DEADLINE_MS, detachRm } from "./helpers/dev-boot";

const HERE = import.meta.dir;
const CARD_TOKENS = `meta:
  project: "Fixture Site"
  theme_mode: "light"
semantic:
  colors:
    light:
      brand:
        accent: "#985304"
        onAccent: "#FFFFFF"
`;
const SOCIAL_CARD = path.join(HERE, "..", "..", "dev-build-astro", "scripts", "social-card.ts");
const VERIFY_SITEMAP = path.join(HERE, "..", "..", "dev-build-astro", "scripts", "verify-sitemap.js");
const VERIFY_PAGE_MAP = path.join(HERE, "..", "..", "dev-build-astro", "scripts", "verify-page-map.js");
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const FILL_LOCAL = path.join(HERE, "..", "scripts", "fill-local.ts");
const CRAWL_COMPARE = path.join(HERE, "..", "scripts", "crawl-compare.ts");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U6 Crawl Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u6-crawl.invalid";

const scratchParents: string[] = [];
const baselineScratchParents: string[] = [];

function trackScratch(dest: string): string {
  scratchParents.push(path.dirname(dest));
  return dest;
}

afterEach(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    detachRm(parent);
  }
});

afterAll(async () => {
  while (baselineScratchParents.length > 0) {
    const parent = baselineScratchParents.pop() as string;
    detachRm(parent);
  }
});

interface RunResult {
  exitCode: number | null;
  out: string;
}

function run(script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

function writeCardTokens(projectDir: string): string {
  const dir = path.join(projectDir, "design-system");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "tokens.yaml"), CARD_TOKENS);
  return dir;
}

function runSocialCard(projectDir: string): void {
  const designSystem = writeCardTokens(projectDir);
  const card = run(SOCIAL_CARD, ["--project-path", projectDir, "--design-system", designSystem]);
  expect(card.exitCode).toBe(0);
}

// The conversion baseline is byte-identical for every case that passes no
// beforeConvert hook: same fixture inputs, same scripts, same env. Converting
// it once per test process and copying per case removes most of the repeated
// write-profile/build-seed/fill-local work that multiplies CPU under lane
// contention — the measured boot-deadline flake family in verify. Cases with
// a hook still convert their own copy, since their inputs differ.
let baselineFilledProject: string | undefined;

async function baselineFilled(): Promise<string> {
  if (baselineFilledProject === undefined) {
    baselineFilledProject = await convertFresh();
  }
  return baselineFilledProject;
}

async function convertFresh(): Promise<string> {
  // The baseline is not per-case scratch: it must survive until afterAll so
  // every case can copy it. Its parent is registered for exit-time cleanup.
  const projectDir = await copyFixture("fixture", os.tmpdir());
  baselineScratchParents.push(path.dirname(projectDir));
  return convertProjectIn(projectDir, undefined);
}

async function convertProject(hook: ((projectDir: string) => void) | undefined): Promise<string> {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  return convertProjectIn(projectDir, hook);
}

async function convertProjectIn(projectDir: string, hook: ((projectDir: string) => void) | undefined): Promise<string> {
  hook?.(projectDir);
  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ]);
  expect(seed.exitCode).toBe(0);
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.exitCode).toBe(0);
  runSocialCard(projectDir);
  return projectDir;
}

async function copyTree(source: string, destParentPrefix: string): Promise<string> {
  const parent = await mkdir(destParentPrefix, { recursive: true }).then(() => destParentPrefix + "-" + process.pid + "-" + Math.random().toString(36).slice(2, 10));
  await mkdir(parent, { recursive: true });
  const dest = path.join(parent, path.basename(source));
  const copied = Bun.spawnSync(["cp", "-a", source, dest], { stdout: "pipe", stderr: "pipe" });
  if ((copied.exitCode ?? 1) !== 0) throw new Error("cp -a baseline failed: " + copied.stderr.toString().slice(-300));
  trackScratch(dest);
  return dest;
}

async function setupFilledProject(opts?: { beforeConvert?: (projectDir: string) => void }): Promise<string> {
  if (opts?.beforeConvert !== undefined) {
    return convertProject(opts.beforeConvert);
  }
  return copyTree(await baselineFilled(), path.join(os.tmpdir(), "crawl-baseline-copy"));
}


test("remote pinned crawl keeps the HTTPS hostname through curl", async () => {
  const projectDir: string = await setupFilledProject();
  const binDir: string = path.join(projectDir, "test-bin");
  const requestsPath: string = path.join(projectDir, "curl-requests.jsonl");
  await mkdir(binDir);
  const curlPath: string = path.join(binDir, "curl");
  await writeFile(curlPath, `#!/usr/bin/env bun
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
const argv = process.argv.slice(2);
appendFileSync(${JSON.stringify(requestsPath)}, JSON.stringify(argv) + "\\n");
const url = new URL(argv[argv.indexOf("-o") + 2]);
const root = ${JSON.stringify(path.join(projectDir, "dist-static"))};
const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
const file = [path.join(root, rel), path.join(root, rel + ".html")].find(existsSync);
const status = file === undefined || url.pathname === "/404" ? 404 : 200;
const body = file === undefined ? Buffer.from("not found") : readFileSync(file);
process.stdout.write("HTTP/1.1 " + status + " Response\\r\\nContent-Type: text/html\\r\\n\\r\\n");
process.stdout.write(body);
`);
  await chmod(curlPath, 0o755);
  const proc = Bun.spawnSync([process.execPath, CRAWL_COMPARE, "--project", projectDir,
    "--base-url", "https://pinned.invalid", "--resolve", "pinned.invalid:443:127.0.0.1"], {
    env: { ...process.env, PATH: binDir + path.delimiter + process.env.PATH }, stdout: "pipe", stderr: "pipe",
  });
  expect(proc.stderr.toString()).toBe("");
  expect(proc.exitCode).toBe(0);
  const requests: string[][] = readFileSync(requestsPath, "utf8").trim().split("\n")
    .map((line: string): string[] => JSON.parse(line) as string[]);
  expect(requests.length).toBeGreaterThan(0);
  for (const argv of requests) {
    expect(argv[argv.indexOf("--resolve") + 1]).toBe("pinned.invalid:443:127.0.0.1");
    const target = argv[argv.indexOf("-o") + 2];
    expect(target).toStartWith("https://pinned.invalid/");
    // The crawl is read-only: a mutating call adds -X or --data to the curl
    // argv, and any admin/API route would resolve under /_emdash/.
    expect(argv).not.toContain("-X");
    expect(argv).not.toContain("--data");
    expect(new URL(target).pathname.startsWith("/_emdash/")).toBe(false);
  }
}, 180000);

interface ManifestEntry {
  route: string;
  status: number;
  location?: string;
}

function assertCrawlOutput(projectDir: string, site: string): void {
  const outDir = path.join(projectDir, "dist-emdash");
  for (const rel of ["index.html", "about.html", "locations/north-town.html", "locations/south-ville.html", "products/widget-a.html", "categories/widgets.html", "sitemap.xml", "robots.txt", "404.html", ".crawl-manifest.json", ".build-origin.json", ".compare-report.json"]) {
    expect(existsSync(path.join(outDir, rel))).toBe(true);
  }
  for (const rel of ["about/index.html", "locations/north-town/index.html", "locations/south-ville/index.html", "products/widget-a/index.html", "categories/widgets/index.html"]) {
    expect(existsSync(path.join(outDir, rel))).toBe(false);
  }
  const notFound = readFileSync(path.join(outDir, "404.html"), "utf8");
  expect(notFound).toContain("<html");

  const manifest = JSON.parse(readFileSync(path.join(outDir, ".crawl-manifest.json"), "utf8")) as ManifestEntry[];
  const byRoute = new Map(manifest.map((m) => [m.route, m]));
  for (const route of ["/", "/about", "/locations/north-town", "/locations/south-ville", "/products/widget-a", "/categories/widgets", "/sitemap.xml", "/robots.txt"]) {
    expect(byRoute.get(route)?.status).toBe(200);
  }
  for (const route of ["/sitemap-pages.xml", "/sitemap-locations.xml", "/sitemap-site.xml"]) {
    expect(byRoute.get(route)?.status).toBe(404);
  }
  for (const route of ["/old-about", "/old-services", "/old.html", "/partner"]) {
    const record = byRoute.get(route);
    expect(record?.status).toBe(301);
    expect(typeof record?.location).toBe("string");
  }
  expect(byRoute.get("/old-about")?.location).toBe("/about");
  expect(byRoute.get("/partner")?.location).toBe("https://example.com/partner");

  const buildOrigin = JSON.parse(readFileSync(path.join(outDir, ".build-origin.json"), "utf8")) as { site: string; base: string; built_root: string; build_id: string; built_at: string; routes: string[] };
  expect(buildOrigin.site).toBe(site);
  expect(buildOrigin.base).toBe("/");
  expect(buildOrigin.built_root).toBe(outDir);
  expect(buildOrigin.build_id).toBe(treeHashSync(outDir, [".build-origin.json"]));
  expect(new Date(buildOrigin.built_at).toISOString()).toBe(buildOrigin.built_at);
  expect(buildOrigin.routes).toEqual(["/", "/404", "/about", "/categories/widgets", "/locations/north-town", "/locations/south-ville", "/products/widget-a"]);
  const published = JSON.parse(readFileSync(path.join(projectDir, ".build-published.json"), "utf8")) as { build_id: string };
  expect(JSON.stringify(published)).toBe(JSON.stringify(buildOrigin));

  const report = JSON.parse(readFileSync(path.join(outDir, ".compare-report.json"), "utf8")) as { version: number; routes: Array<{ route: string; statusEmdash: number; statusApproved: number }>; issues: Array<{ route: string; aspect: string; code: string; detail: string }> };
  expect(report.version).toBe(1);
  expect(report.routes.map((r) => r.route).sort()).toEqual(["/", "/404", "/about", "/categories/widgets", "/locations/north-town", "/locations/south-ville", "/products/widget-a"]);
  for (const route of report.routes) {
    const expected = route.route === "/404" ? 404 : 200;
    expect(route.statusEmdash).toBe(expected);
    expect(route.statusApproved).toBe(expected);
  }
  // Parity is the assertion target: the rendered EmDash site must carry no
  // route/aspect mismatches against the static build (U11).
  expect(report.issues).toEqual([]);

  // The adapter serves images through /_image: the crawled EmDash page must
  // embed the delivery URL, while the approved static page keeps its literal
  // file URL. Byte-parity between them is proven by the report above through
  // the original behind href, not by equal served bytes.
  const emdashHtml = readFileSync(path.join(outDir, "index.html"), "utf8");
  expect(emdashHtml).toContain("/_image?");
  expect(emdashHtml).toContain("href=%2F_emdash%2Fapi%2Fmedia%2Ffile%2F");
  const staticHtml = readFileSync(path.join(projectDir, "dist-static", "index.html"), "utf8");
  expect(staticHtml).toContain('src="/images/gallery-1.jpg"');
}

/**
 * Swap the media_path URL strings of the home gallery's first two images in
 * the regenerated fill seed (.emdash/seed.json) after build-seed, so the PUT
 * phase assigns the uploaded media ids to the opposite slots.
 */
async function swapGalleryImages(projectDir: string): Promise<void> {
  const seedPath = path.join(projectDir, ".emdash", "seed.json");
  const fill = JSON.parse(readFileSync(seedPath, "utf8")) as {
    content: Record<string, Array<{ slug?: string; data: Record<string, unknown> }>>;
  };
  const pages = fill.content["pages"];
  const home = pages?.find((entry) => entry.slug === "home");
  expect(home, "home entry missing from fill seed").toBeTruthy();
  const swaps = { "/images/gallery-1.jpg": "/images/gallery-2.jpg", "/images/gallery-2.jpg": "/images/gallery-1.jpg" } as const;
  let swapped = 0;
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (node === null || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (key === "media_path" && typeof value === "string" && value in swaps) {
        (node as Record<string, unknown>)[key] = swaps[value as keyof typeof swaps];
        swapped++;
      } else {
        walk(value);
      }
    }
  };
  walk((home as { data: Record<string, unknown> }).data);
  expect(swapped).toBe(2);
  await writeFile(seedPath, JSON.stringify(fill, null, 2) + "\n");
}

function assertExitNamesFirstIssue(out: string, code: "COMPARE_MISMATCH" | "TEXT_NOT_ON_STATIC", projectDir: string): void {
  expect(out).toContain(code);
  const report = JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".compare-report.json"), "utf8")) as { issues: Array<{ route: string; aspect: string; code: string }> };
  const first = report.issues.find((i) => i.code === code) as { route: string; aspect: string };
  expect(out).toContain(first.route);
  expect(out).toContain(first.aspect);
}

test("crawl-compare crawls local and --base-url on a filled project", async () => {
  const projectDir = await setupFilledProject();
  // Clear fill-local's dev log before observing the crawl.
  await rm(path.join(projectDir, ".astro"), { recursive: true, force: true });

  const local = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(local.out).not.toContain("FAILED");
  expect(local.exitCode).toBe(0);
  const localOrigin = (JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".build-origin.json"), "utf8")) as { site: string }).site;
  expect(localOrigin.startsWith("http://127.0.0.1:")).toBe(true);
  assertCrawlOutput(projectDir, localOrigin);

  // Astro dev removes its lock on shutdown and leaves its log.
  expect(existsSync(path.join(projectDir, "dist", "server", "wrangler.json"))).toBe(true);
  expect(existsSync(path.join(projectDir, ".astro", "dev.log"))).toBe(false);

  // criterion 3 production parity: the crawled production page carries the
  // hoisted motion module chunk and the island runtime exactly once each.
  const crawledIndex = readFileSync(path.join(projectDir, "dist-emdash", "index.html"), "utf8");
  const moduleScripts = crawledIndex.match(/<script type="module"/g) ?? [];
  expect(moduleScripts.length).toBe(1);
  const islandRuntimes = crawledIndex.split('customElements.define("astro-island"').length - 1;
  expect(islandRuntimes).toBe(1);
  // the same hold for the 404 route, whose static file mounts its own copy
  // of the motion script (chunk basenames differ there; compare keys them
  // by content hash).
  const crawled404 = readFileSync(path.join(projectDir, "dist-emdash", "404.html"), "utf8");
  expect((crawled404.match(/<script type="module"/g) ?? []).length).toBe(1);
  // static-head-and-urls criterion 5, production half: the crawl's 404.html
  // is the site's real 404 page the unknown-path probe answered — robots
  // noindex, the 404 copy, the site chrome — never a plain-text fallback.
  expect(crawled404).toContain('<meta name="robots" content="noindex"');
  expect(crawled404).toContain("Page not found");
  expect(crawled404).toContain("<header");

  // F1: the snapshot is the served page verbatim — real hashed asset URLs
  // survive in the written route HTML; asset keys exist only inside compare.
  expect(crawledIndex).not.toContain("asset:");
  expect(crawledIndex).toMatch(/\/_astro\//);

  // production-compare: the --base-url half crawls a production build serve
  // too — same product surface as the local path (startProductionEmDash).
  const port = await freePort();
  const server = await startProductionEmDash({ deadlineMs: DEV_BOOT_DEADLINE_MS, projectPath: projectDir, port, localId: "emdash-src" });
  try {
    await rm(path.join(projectDir, "dist-emdash"), { recursive: true, force: true });
    const remote = run(CRAWL_COMPARE, ["--project", projectDir, "--base-url", server.origin]);
    expect(remote.exitCode).toBe(0);
    assertCrawlOutput(projectDir, server.origin);
  } finally {
    await server.stop();
  }
}, 300000);

// convert-fit-parity criteria 1 and 3: a converted site whose static routes
// carry their own application/ld+json blocks serves each route's own blocks
// and no other JSON-LD, while a static route with no blocks emits none.
// Under the first-found SITE_GRAPH paste the 404 block landed on every page
// and crawl-compare reported json-ld mismatches.
test("each served route carries its own static JSON-LD and no other", async () => {
  const homeGraph = JSON.stringify({ "@type": "Organization", "name": "Fixture Site", "@id": "https://fixture-static.test/#org" });
  const homeFaq = JSON.stringify({ "@type": "FAQPage", "mainEntity": [{ "@type": "Question", "name": "Home question" }] });
  const aboutGraph = JSON.stringify({ "@type": "AboutPage", "name": "About Fixture", "@id": "https://fixture-static.test/about#page" });
  const notFoundBreadcrumb = JSON.stringify({ "@type": "BreadcrumbList", "itemListElement": [{ "position": 1, "name": "Missing" }] });
  const projectDir = await setupFilledProject({
    beforeConvert: (dir) => stampJsonLd(dir, {
      "index.html": [homeGraph, homeFaq],
      "about.html": [aboutGraph],
      "404.html": [notFoundBreadcrumb],
      "locations/north-town.html": [JSON.stringify({ "@type": "MedicalProcedure", "name": "North town" })],
    }),
  });
  const result = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(result.out).not.toContain("FAILED");
  expect(result.exitCode).toBe(0);
  const report = JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".compare-report.json"), "utf8")) as { issues: Array<{ route: string; aspect: string; code: string }> };
  expect(report.issues.filter((issue) => issue.aspect === "json-ld")).toEqual([]);

  const outDir = path.join(projectDir, "dist-emdash");
  const home = readFileSync(path.join(outDir, "index.html"), "utf8");
  expect(home).toContain(homeGraph);
  expect(home).toContain(homeFaq);
  expect(home).not.toContain(aboutGraph);
  expect(home).not.toContain(notFoundBreadcrumb);
  const about = readFileSync(path.join(outDir, "about.html"), "utf8");
  expect(about).toContain(aboutGraph);
  expect(about).not.toContain(homeGraph);
  expect(about).not.toContain("MedicalProcedure");
  // criterion 3: south-ville had no blocks; the page emits none.
  expect(readFileSync(path.join(outDir, "locations", "south-ville.html"), "utf8")).not.toContain("application/ld+json");
  const north = readFileSync(path.join(outDir, "locations", "north-town.html"), "utf8");
  expect(north).toContain("MedicalProcedure");
  expect(north).not.toContain(homeGraph);
  // The /404 page route carries its own captured block and nothing else
  // (dist-emdash/404.html is the 404 HTML the crawler records).
  const notFound = readFileSync(path.join(outDir, "404.html"), "utf8");
  expect(notFound).toContain(notFoundBreadcrumb);
  expect(notFound).not.toContain(homeGraph);
  expect(notFound).not.toContain(aboutGraph);
}, 300000);

test("two same-sized images swapped fails image-digest", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ]);
  expect(seed.exitCode).toBe(0);
  await swapGalleryImages(projectDir);
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.exitCode).toBe(0);
  runSocialCard(projectDir);

  const result = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(result.exitCode).toBe(1);
  assertExitNamesFirstIssue(result.out, "COMPARE_MISMATCH", projectDir);
  const report = JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".compare-report.json"), "utf8")) as { issues: Array<{ aspect: string }> };
  expect(report.issues.map((i) => i.aspect)).toContain("image-digest");
}, 300000);

// ---- social-preview-card (criteria 7, 8, 10) ----

function htmlFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(abs));
    else if (entry.name.endsWith(".html")) out.push(abs);
  }
  return out;
}

function socialTags(html: string): { og: string[]; tw: string[] } {
  const og = [...html.matchAll(/<meta\s+property="og:image"\s+content="([^"]*)"\s*\/?>/g)].map((m) => m[1] as string);
  const tw = [...html.matchAll(/<meta\s+name="twitter:image"\s+content="([^"]*)"\s*\/?>/g)].map((m) => m[1] as string);
  return { og, tw };
}

test("crawled pages carry production social tags and dist-emdash holds the served card bytes", async () => {
  const projectDir = await setupFilledProject();
  const cardPath = path.join(projectDir, "public", "og-image.jpg");
  expect(existsSync(cardPath)).toBe(true);

  const result = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(result.out).not.toContain("FAILED");
  expect(result.exitCode).toBe(0);

  const outDir = path.join(projectDir, "dist-emdash");
  const crawlOrigin = (JSON.parse(readFileSync(path.join(outDir, ".build-origin.json"), "utf8")) as { site: string }).site;
  expect(crawlOrigin.startsWith("http://127.0.0.1:")).toBe(true);

  // criterion 7: every crawled page except 404 carries exactly one og:image
  // and one identical twitter:image on the approved static origin, and the
  // default card lands on the routes whose seo.ogImage is null.
  const pages = htmlFiles(outDir).filter((f) => path.basename(f) !== "404.html");
  expect(pages.length).toBeGreaterThanOrEqual(6);
  for (const file of pages) {
    const { og, tw } = socialTags(readFileSync(file, "utf8"));
    expect(og.length, file).toBe(1);
    expect(tw.length, file).toBe(1);
    expect(og[0]).toBe(tw[0]);
    expect(og[0]).toBe("https://fixture-static.test/og-image.jpg");
  }

  // criterion 7: the captured card is byte-identical to what public/ held.
  const captured = readFileSync(path.join(outDir, "og-image.jpg"));
  expect(captured.equals(readFileSync(cardPath))).toBe(true);

  // criterion 8: the crawl ran only against the local server — fixture-static.test
  // is an unresolvable host, so a successful crawl with production-origin tags
  // proves no request went to the recorded production host — and the EmDash
  // sitemap-shape branch passes the captured tree.
  const gate = run(VERIFY_SITEMAP, [projectDir, "--dist-root", outDir, "--runtime", "emdash"]);
  expect(gate.exitCode).toBe(0);
}, 300000);

test("a social-image fetch answered with HTML fails non-zero naming the URL", async () => {
  const projectDir = await setupFilledProject({
    beforeConvert: (dir) => {
      const layout = path.join(dir, "src", "layouts", "BaseLayout.astro");
      writeFileSync(layout, readFileSync(layout, "utf8").replace("<head>", '<head><meta property="og:image" content="https://fixture-static.test/about"><meta name="twitter:image" content="https://fixture-static.test/about">'));
    },
  });
  const result = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(result.exitCode).toBe(1);
  expect(result.out).toContain("SOCIAL_IMAGE_FETCH_FAILED");
  expect(result.out).toContain("/about");
}, 300000);

test("a social-image fetch answered with a non-success status fails non-zero naming the URL", async () => {
  const projectDir = await setupFilledProject({
    beforeConvert: (dir) => {
      const layout = path.join(dir, "src", "layouts", "BaseLayout.astro");
      writeFileSync(layout, readFileSync(layout, "utf8").replace("<head>", '<head><meta property="og:image" content="https://fixture-static.test/card-gone.jpg"><meta name="twitter:image" content="https://fixture-static.test/card-gone.jpg">'));
    },
  });
  const result = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(result.exitCode).toBe(1);
  expect(result.out).toContain("SOCIAL_IMAGE_FETCH_FAILED");
  expect(result.out).toContain("card-gone.jpg");
}, 300000);

test("crawl-compare exits TEXT_NOT_ON_STATIC with priority and still writes files", async () => {
  const projectDir = await setupFilledProject();
  const staticIndex = path.join(projectDir, "dist-static", "index.html");
  const html = readFileSync(staticIndex, "utf8");
  expect(html).toContain("<p>Story body intro.</p>");
  await writeFile(staticIndex, html.replace("<p>Story body intro.</p>", ""));
  const result = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(result.exitCode).toBe(1);
  assertExitNamesFirstIssue(result.out, "TEXT_NOT_ON_STATIC", projectDir);
  const outDir = path.join(projectDir, "dist-emdash");
  for (const rel of ["index.html", "about.html", ".compare-report.json", ".crawl-manifest.json", ".build-origin.json"]) {
    expect(existsSync(path.join(outDir, rel))).toBe(true);
  }
}, 300000);

// check.repair F2: a valid Astro build with the default trailingSlash
// policy records trailing_slash "ignore" and converts fine; the crawl must
// carry it instead of hard-erroring. The served side is the static tree
// itself (parity is trivially exact), isolating the policy carry.
test("a static build with trailing_slash ignore crawls instead of failing the policy read", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { cpSync } = await import("node:fs");
  cpSync(path.join(projectDir, "dist"), path.join(projectDir, "dist-static"), { recursive: true });
  mkdirSync(path.join(projectDir, "seed"), { recursive: true });
  writeFileSync(path.join(projectDir, "seed", "seed.json"), JSON.stringify({ collections: [] }) + "\n");
  mkdirSync(path.join(projectDir, "src", "emdash"), { recursive: true });
  writeFileSync(
    path.join(projectDir, "src", "emdash", "static-build.json"),
    JSON.stringify({ version: 1, trailing_slash: "ignore", title_form: "suffixed" }) + "\n",
  );
  writeFileSync(
    path.join(projectDir, "src", "emdash", "redirect-sources.json"),
    JSON.stringify({ version: 1, sources: [] }) + "\n",
  );

  const serverScript = path.join(projectDir, "serve-static.ts");
  writeFileSync(serverScript, `
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
const root = process.argv[2] as string;
const port = Number(process.argv[3]);
const types: Record<string, string> = {
  ".html": "text/html", ".css": "text/css", ".js": "text/javascript",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".xml": "application/xml",
  ".txt": "text/plain", ".woff2": "font/woff2",
};
Bun.serve({
  port,
  fetch(req) {
    const url = new URL(req.url);
    const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const file = path.join(root, rel);
    if (existsSync(file)) {
      const ext = path.extname(file);
      return new Response(readFileSync(file), { headers: { "Content-Type": types[ext] ?? "application/octet-stream" } });
    }
    return new Response("not found", { status: 404 });
  },
});
console.log("serving");
`);

  const port = await freePort();
  const server = Bun.spawn([process.execPath, serverScript, path.join(projectDir, "dist-static"), String(port)], {
    stdout: "pipe", stderr: "pipe",
  });
  try {
    const origin = "http://127.0.0.1:" + String(port);
    let up = false;
    for (let i = 0; i < 40 && !up; i++) {
      try { const probe = await fetch(origin + "/"); up = probe.status === 200; } catch { /* not yet */ }
      if (!up) await new Promise((resolve) => setTimeout(resolve, 250));
    }
    expect(up).toBe(true);
    const compare = run(CRAWL_COMPARE, ["--project", projectDir, "--base-url", origin]);
    expect(compare.exitCode).toBe(0);
    expect(compare.out).toContain("crawl-compare: ok");
  } finally {
    server.kill();
  }
}, 180000);

// check.repair F10 round 2: the real always-slash offer conversion — the
// bare page-entry-map route answers 307 to the slash form in workerd, and
// the robots evidence lives on the final HTML page the carried slash policy
// selects. Correct omission must pass both gates; incorrect listing must
// fail SITEMAP_NOINDEX_LISTED. The offer is editor-noindexed through the
// seed-time seo plan, the same entry seo update an editor save writes.
test("an always-slash conversion passes both gates for an editor-noindexed offer and rejects its listing", async () => {
  const projectDir = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  // The always-slash mutation: policy flip plus directory build plus slashed
  // navigation hrefs, then a full static rebuild so the approved tree is the
  // real Astro output for the mutation.
  const configPath = path.join(projectDir, "astro.config.mjs");
  let config = readFileSync(configPath, "utf8");
  config = config.replace("trailingSlash: 'never',", "trailingSlash: 'always',");
  config = config.replace("    format: 'file',", "    format: 'directory',");
  expect(config).toContain("trailingSlash: 'always'");
  writeFileSync(configPath, config);
  const navPath = path.join(projectDir, "src", "data", "shared", "navigation.json");
  const nav = JSON.parse(readFileSync(navPath, "utf8")) as unknown;
  const slashNav = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) slashNav(item);
      return;
    }
    if (node !== null && typeof node === "object") {
      for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
        if (key === "href" && typeof value === "string" && value.startsWith("/") && value !== "/" && !value.endsWith("/") && !value.split("/").pop()?.includes(".")) {
          (node as Record<string, unknown>)[key] = value + "/";
        } else {
          slashNav(value);
        }
      }
    }
  };
  slashNav(nav);
  writeFileSync(navPath, JSON.stringify(nav, null, 2) + "\n");
  const cleanEnv: Record<string, string | undefined> = { ...process.env };
  delete cleanEnv["NODE_ENV"];
  const install = Bun.spawnSync([process.execPath, "install", "--backend=copyfile"], {
    cwd: projectDir, stdout: "pipe", stderr: "pipe", env: cleanEnv,
  });
  expect(install.exitCode).toBe(0);
  await rm(path.join(projectDir, "dist"), { recursive: true, force: true });
  const astroBin = path.join(projectDir, "node_modules", ".bin", "astro");
  const build = Bun.spawnSync([astroBin, "build"], {
    cwd: projectDir, stdout: "pipe", stderr: "pipe",
    env: { ...cleanEnv, SITE: "https://fixture-static.test" },
  });
  expect(build.exitCode).toBe(0);
  const rebuiltRecord = JSON.parse(readFileSync(path.join(projectDir, "dist", ".build-origin.json"), "utf8")) as { trailing_slash: string };
  expect(rebuiltRecord.trailing_slash).toBe("always");

  const mapsDir = path.join(projectDir, "inputs", "composition-maps");
  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", mapsDir,
    "--offer-slug", "spring-sale",
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", mapsDir,
    "--offer-slug", "spring-sale",
  ]);
  expect(seed.exitCode).toBe(0);
  // The editor's noindex: the seo plan carries the entry seo update
  // fill-local PUTs with the entry, the same write an editor save sends.
  const fillSeed = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8")) as { content: Record<string, Array<{ slug?: string }>> };
  const offerCollection = Object.keys(fillSeed.content).find((key) => key.includes("spring"));
  expect(offerCollection).toBeDefined();
  const offerSlugEntry = (fillSeed.content[offerCollection as string] ?? [])[0]?.slug;
  expect(typeof offerSlugEntry).toBe("string");
  const seoPlanPath = path.join(projectDir, ".emdash", "seo-plan.json");
  const seoPlan = JSON.parse(readFileSync(seoPlanPath, "utf8")) as { version: number; entries: Array<{ collection: string; slug: string; seo: Record<string, unknown> }> };
  seoPlan.entries.push({ collection: offerCollection as string, slug: offerSlugEntry as string, seo: { noIndex: true } });
  writeFileSync(seoPlanPath, JSON.stringify(seoPlan, null, 2) + "\n");
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.exitCode).toBe(0);
  runSocialCard(projectDir);
  const compare = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(compare.out).not.toContain("SOCIAL_IMAGE_FETCH_FAILED");
  expect(compare.exitCode).toBe(0);

  // The inventory row keeps the page-entry-map route identity: the bare
  // route, the 307 the worker answers, and the robots evidence from the
  // final slashed HTML page.
  const crawlDir = path.join(projectDir, "dist-emdash");
  const manifest = JSON.parse(readFileSync(path.join(crawlDir, ".crawl-manifest.json"), "utf8")) as Array<{ route: string; status: number; location?: string; robots?: string }>;
  const offerRow = manifest.find((entry) => entry.route === "/spring-sale");
  expect(offerRow).toBeDefined();
  expect(offerRow?.status).toBe(307);
  expect(offerRow?.robots).toContain("noindex");
  expect(existsSync(path.join(crawlDir, "spring-sale", "index.html"))).toBe(false);

  // Correct omission passes both gates.
  const sitemapGate = run(VERIFY_SITEMAP, [projectDir, "--dist-root", crawlDir, "--runtime", "emdash"]);
  expect(sitemapGate.exitCode).toBe(0);
  expect(sitemapGate.out).toContain("sitemap-shape: ok");
  const pageMapGate = run(VERIFY_PAGE_MAP, [projectDir, "--dist-root", crawlDir]);
  expect(pageMapGate.exitCode).toBe(0);

  // Incorrect listing fails SITEMAP_NOINDEX_LISTED.
  const sitemapPath = path.join(crawlDir, "sitemap.xml");
  writeFileSync(
    sitemapPath,
    readFileSync(sitemapPath, "utf8").replace("</urlset>", "  <url><loc>https://fixture-static.test/spring-sale/</loc></url>\n</urlset>"),
  );
  const listed = run(VERIFY_SITEMAP, [projectDir, "--dist-root", crawlDir, "--runtime", "emdash"]);
  expect(listed.exitCode).toBe(1);
  expect(listed.out).toContain("SITEMAP_NOINDEX_LISTED");
}, 480000);

// check.repair F10: the inventory fetch for a conversion-added route records
// the runtime's robots answer in the crawl manifest — the only indexability
// evidence the sitemap gate can use for a member whose html never enters the
// parity snapshot. The served side is the static tree plus one extra page
// answering robots noindex, standing in for the editor-noindexed offer.
test("a conversion-added route's inventory row carries the runtime robots answer", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const { cpSync } = await import("node:fs");
  cpSync(path.join(projectDir, "dist"), path.join(projectDir, "dist-static"), { recursive: true });
  mkdirSync(path.join(projectDir, "seed"), { recursive: true });
  writeFileSync(path.join(projectDir, "seed", "seed.json"), JSON.stringify({ collections: [] }) + "\n");
  mkdirSync(path.join(projectDir, "src", "emdash"), { recursive: true });
  writeFileSync(
    path.join(projectDir, "src", "emdash", "static-build.json"),
    JSON.stringify({ version: 1, trailing_slash: "never", title_form: "suffixed" }) + "\n",
  );
  writeFileSync(
    path.join(projectDir, "src", "emdash", "redirect-sources.json"),
    JSON.stringify({ version: 1, sources: [] }) + "\n",
  );
  // The conversion-added member: a page-entry-map row with no crawled
  // counterpart in the parity snapshot.
  writeFileSync(
    path.join(projectDir, "page-entry-map.json"),
    JSON.stringify([{ route: "/spring-sale", data_file: null, collection: "offers", entry_id: "01J0000000000000000000099", blocks: [] }]) + "\n",
  );

  const serverScript = path.join(projectDir, "serve-static.ts");
  writeFileSync(serverScript, `
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
const root = process.argv[2] as string;
const port = Number(process.argv[3]);
const types: Record<string, string> = {
  ".html": "text/html", ".css": "text/css", ".js": "text/javascript",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".xml": "application/xml",
  ".txt": "text/plain", ".woff2": "font/woff2",
};
const OFFER = '<!doctype html><html><head><title>Spring sale</title><meta name="robots" content="noindex, follow"></head><body><h1>Spring sale</h1></body></html>';
Bun.serve({
  port,
  fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/spring-sale") {
      return new Response(OFFER, { headers: { "Content-Type": "text/html" } });
    }
    const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const file = path.join(root, rel);
    if (existsSync(file)) {
      const ext = path.extname(file);
      return new Response(readFileSync(file), { headers: { "Content-Type": types[ext] ?? "application/octet-stream" } });
    }
    return new Response("not found", { status: 404 });
  },
});
console.log("serving");
`);

  const port = await freePort();
  const server = Bun.spawn([process.execPath, serverScript, path.join(projectDir, "dist-static"), String(port)], {
    stdout: "pipe", stderr: "pipe",
  });
  try {
    const origin = "http://127.0.0.1:" + String(port);
    let up = false;
    for (let i = 0; i < 40 && !up; i++) {
      try { const probe = await fetch(origin + "/"); up = probe.status === 200; } catch { /* not yet */ }
      if (!up) await new Promise((resolve) => setTimeout(resolve, 250));
    }
    expect(up).toBe(true);
    run(CRAWL_COMPARE, ["--project", projectDir, "--base-url", origin]);
    const manifest = JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".crawl-manifest.json"), "utf8")) as Array<{ route: string; status: number; robots?: string }>;
    const row = manifest.find((entry) => entry.route === "/spring-sale");
    expect(row).toBeDefined();
    expect(row?.status).toBe(200);
    expect(row?.robots).toBe("noindex, follow");
    // The inventory contract stands: no offer html inside the parity tree.
    expect(existsSync(path.join(projectDir, "dist-emdash", "spring-sale.html"))).toBe(false);
  } finally {
    server.kill();
  }
}, 180000);

test("root-routes fixture crawls clean in production under offer conversion", async () => {
  // F6: the root-routes fixture's conversion passes --offer-slug spring-sale;
  // the offer is a conversion addition with no static counterpart, so the
  // static page map lists no offer row and the production crawl proves parity
  // on the fixture's real static routes. This is the third fixture's
  // production parity proof.
  const projectDir = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  const mapsDir = path.join(projectDir, "inputs", "composition-maps");
  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", mapsDir,
    "--offer-slug", "spring-sale",
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", mapsDir,
    "--offer-slug", "spring-sale",
  ]);
  expect(seed.exitCode).toBe(0);
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.exitCode).toBe(0);
  runSocialCard(projectDir);
  const compare = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(compare.out).not.toContain("SOCIAL_IMAGE_FETCH_FAILED");
  expect(compare.exitCode).toBe(0);
  const report = JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".compare-report.json"), "utf8")) as { issues: Array<{ route: string; aspect: string; code: string; detail: string }> };
  expect(report.issues).toEqual([]);
  const crawlDir = path.join(projectDir, "dist-emdash");
  const manifest = JSON.parse(readFileSync(path.join(crawlDir, ".crawl-manifest.json"), "utf8")) as Array<{ route: string; status: number }>;
  expect(manifest).toContainEqual({ route: "/__emdash-unknown-404-probe", status: 404 });
  const notFound = readFileSync(path.join(crawlDir, "404.html"), "utf8");
  expect(notFound).toContain('<meta name="robots" content="noindex"');
  expect(notFound).toContain("Page not found");
  expect(notFound).toContain("<header");

  // check.repair F9: both blocking gates pass over the same real offer
  // conversion output — the sitemap gate for the membership contract, the
  // page-map gate for the parity snapshot. The conversion-added offer must
  // not break either.
  const sitemapGate = run(VERIFY_SITEMAP, [projectDir, "--dist-root", crawlDir, "--runtime", "emdash"]);
  expect(sitemapGate.exitCode).toBe(0);
  expect(sitemapGate.out).toContain("sitemap-shape: ok");
  const pageMapGate = run(VERIFY_PAGE_MAP, [projectDir, "--dist-root", crawlDir]);
  expect(pageMapGate.exitCode).toBe(0);
}, 480000);
