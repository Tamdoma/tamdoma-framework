import { afterEach, expect, test } from "bun:test";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parse } from "node-html-parser";
import { copyFixture, freePort, stampJsonLd } from "./helpers/index";
import { startProductionEmDash, startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import { DEV_BOOT_DEADLINE_MS } from "./helpers/dev-boot";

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
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const FILL_LOCAL = path.join(HERE, "..", "scripts", "fill-local.ts");
const CRAWL_COMPARE = path.join(HERE, "..", "scripts", "crawl-compare.ts");
const VERIFY_SITEMAP = path.join(HERE, "..", "..", "dev-build-astro", "scripts", "verify-sitemap.js");
const VERIFY_PAGE_MAP = path.join(HERE, "..", "..", "dev-build-astro", "scripts", "verify-page-map.js");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "SP Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.sp.invalid";

const scratchParents: string[] = [];

function trackScratch(dest: string): string {
  scratchParents.push(path.dirname(dest));
  return dest;
}

afterEach(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    await rm(parent, { recursive: true, force: true });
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

function runInDir(script: string, args: string[], cwd: string): RunResult {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    cwd,
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

function writeCardTokens(projectDir: string): void {
  const dir = path.join(projectDir, "design-system");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "tokens.yaml"), CARD_TOKENS);
}

function runSocialCard(projectDir: string): void {
  writeCardTokens(projectDir);
  const card = run(SOCIAL_CARD, ["--project-path", projectDir, "--design-system", path.join(projectDir, "design-system")]);
  expect(card.exitCode).toBe(0);
}

function conversionArgs(projectDir: string): string[] {
  return [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ];
}

function seedArgs(projectDir: string): string[] {
  return [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ];
}

/** Recursive map over a navigation.json tree: local hrefs gain the trailing slash. */
function slashHrefs(value: unknown): void {
  if (Array.isArray(value)) {
    for (const item of value) slashHrefs(item);
    return;
  }
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    if (typeof record["href"] === "string") {
      const href = record["href"] as string;
      if (href.startsWith("/") && href !== "/" && !href.endsWith("/")) {
        record["href"] = href + "/";
      }
    }
    for (const key of Object.keys(record)) {
      if (key !== "href") slashHrefs(record[key]);
    }
  }
}

/** Walk one tree for html files, posix rel paths. */
function htmlFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith(".html")) {
        out.push(path.relative(root, full).split(path.sep).join("/"));
      }
    }
  };
  walk(root);
  return out.sort();
}

/**
 * Rebuild the fixture's static dist after mutating astro.config.mjs. The
 * committed dist/ tree is replaced byte-for-byte; the .cjs build hooks
 * rewrite .build-origin.json and the page map at build end.
 */
function rebuildStaticDist(projectDir: string): void {
  // NODE_ENV must not leak in: bun test sets it to "test", and vite-plugin-svelte
  // compiles dev-mode islands (locator tuples) for any non-production value,
  // deviating the rebuilt static chunks from the production-compiled EmDash
  // build by construction (local-dev.ts pins NODE_ENV production for the same
  // reason). Deleting it yields vite's production default for a build.
  const cleanEnv: Record<string, string | undefined> = { ...process.env };
  delete cleanEnv["NODE_ENV"];
  const install = Bun.spawnSync([process.execPath, "install", "--backend=copyfile"], {
    cwd: projectDir, stdout: "pipe", stderr: "pipe",
    env: cleanEnv,
  });
  expect(install.exitCode).toBe(0);
  const astro = path.join(projectDir, "node_modules", ".bin", "astro");
  const build = Bun.spawnSync([astro, "build"], {
    cwd: projectDir, stdout: "pipe", stderr: "pipe",
    env: { ...cleanEnv, SITE: "https://fixture-static.test" },
  });
  expect(build.exitCode).toBe(0);
}

async function setupFilledProject(opts?: { beforeConvert?: (projectDir: string) => void }): Promise<string> {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  opts?.beforeConvert?.(projectDir);
  const profile = run(WRITE_PROFILE, conversionArgs(projectDir));
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, seedArgs(projectDir));
  expect(seed.exitCode).toBe(0);
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.exitCode).toBe(0);
  runSocialCard(projectDir);
  return projectDir;
}

/** Mutation shared by the always-slash conversion: directory build, slashed navigation hrefs. */
function mutateAlwaysSlash(projectDir: string): void {
  const configPath = path.join(projectDir, "astro.config.mjs");
  let config = readFileSync(configPath, "utf8");
  // Target the settings lines with indentation: the same strings appear in
  // the config's own comments above them.
  config = config.replace("  trailingSlash: 'never',", "  trailingSlash: 'always',");
  config = config.replace("    format: 'file',", "    format: 'directory',");
  expect(config).toContain("trailingSlash: 'always'");
  expect(config).toContain("format: 'directory'");
  writeFileSync(configPath, config);
  const navPath = path.join(projectDir, "src", "data", "shared", "navigation.json");
  const nav = JSON.parse(readFileSync(navPath, "utf8")) as Record<string, unknown>;
  slashHrefs(nav);
  writeFileSync(navPath, JSON.stringify(nav, null, 2) + "\n");
}

/** Post-build head edit: /about becomes the noindex static page, canonical removed. */
function noindexAboutPage(projectDir: string): void {
  const file = path.join(projectDir, "dist", "about", "index.html");
  const html = readFileSync(file, "utf8");
  expect(html).toContain('<link rel="canonical"');
  const edited = html
    .replace(/<link rel="canonical"[^>]*>/, "")
    .replace("</title>", '</title><meta name="robots" content="noindex, follow">');
  writeFileSync(file, edited);
}

// static-head-and-urls criterion 1 (+3, +5): a static build with
// trailingSlash 'always' converts keeping the slash in canonicals, menu
// hrefs and sitemap locs; the slashless page path answers 307 to the slash
// form with the query kept; the noindex /about converts to robots noindex
// with no canonical and drops out of the sitemap; the production crawl's
// 404.html is the site's 404 page for an unknown path.
test("an always-slash static build converts keeping slashes, noindex and the real 404", async () => {
  const projectDir = await setupFilledProject({
    beforeConvert: (projectDir) => {
      mutateAlwaysSlash(projectDir);
      rebuildStaticDist(projectDir);
      noindexAboutPage(projectDir);
      stampJsonLd(projectDir, {
        "about/index.html": [JSON.stringify({ "@type": "AboutPage", "name": "About Fixture" })],
      });
    },
  });

  // The converter-written build profile records the carried policy.
  const staticBuild = JSON.parse(
    readFileSync(path.join(projectDir, "src", "emdash", "static-build.json"), "utf8"),
  ) as { trailing_slash?: string };
  expect(staticBuild.trailing_slash).toBe("always");

  const result = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(result.out).not.toContain("FAILED");
  expect(result.exitCode).toBe(0);
  const report = JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".compare-report.json"), "utf8")) as { issues: unknown[] };
  expect(report.issues).toEqual([]);

  // The sitemap and page-map gates pass the converted always-slash site.
  const distRoot = path.join(projectDir, "dist-emdash");
  const sitemapGate = run(VERIFY_SITEMAP, [projectDir, "--dist-root", distRoot, "--runtime", "emdash"]);
  expect(sitemapGate.out).toContain("sitemap-shape: ok");
  expect(sitemapGate.exitCode).toBe(0);
  const pageMapGate = run(VERIFY_PAGE_MAP, [projectDir, "--dist-root", distRoot]);
  expect(pageMapGate.exitCode).toBe(0);

  // The crawled tree is directory layout, and its record carries the policy.
  const outDir = path.join(projectDir, "dist-emdash");
  expect(existsSync(path.join(outDir, "about", "index.html"))).toBe(true);
  expect(existsSync(path.join(outDir, "locations", "north-town", "index.html"))).toBe(true);
  expect(existsSync(path.join(outDir, "about.html"))).toBe(false);
  const record = JSON.parse(readFileSync(path.join(outDir, ".build-origin.json"), "utf8")) as { format: string; trailing_slash: string };
  expect(record.format).toBe("directory");
  expect(record.trailing_slash).toBe("always");

  // The noindex /about carries robots noindex and no canonical.
  const about = readFileSync(path.join(outDir, "about", "index.html"), "utf8");
  expect(about).toContain('<meta name="robots" content="noindex"');
  expect(about).not.toContain('rel="canonical"');
  // Its own JSON-LD survives the slash form: the lookup ignores the slash.
  expect(about).toContain('"@type":"AboutPage"');

  // An indexable page keeps its canonical at the slash form.
  const north = readFileSync(path.join(outDir, "locations", "north-town", "index.html"), "utf8");
  expect(north).toContain('rel="canonical"');
  expect(north).toMatch(/rel="canonical" href="[^"]*\/locations\/north-town\/"/);
  expect(north).not.toContain('"noindex"');

  // Seeded menu items copied from the static navigation keep their slash.
  expect(north).toContain('href="/locations/south-ville/"');
  expect(north).toContain('href="/about/"');

  // The sitemap lists slash locs and drops the noindex /about.
  const sitemap = readFileSync(path.join(outDir, "sitemap.xml"), "utf8");
  expect(sitemap).toMatch(/<loc>[^<]*\/locations\/north-town\/<\/loc>/);
  expect(sitemap).toMatch(/<loc>[^<]*\/products\/widget-a\/<\/loc>/);
  expect(sitemap).not.toContain("/about</loc>");
  expect(sitemap).not.toContain("/about/</loc>");

  // The production crawl's 404.html is the site's real 404 page for the
  // unknown-path probe: robots noindex, the page copy, and the site chrome.
  const notFound = readFileSync(path.join(outDir, "404.html"), "utf8");
  expect(notFound).toContain('<meta name="robots" content="noindex"');
  expect(notFound).toContain("Page not found");
  expect(notFound).toContain("<header");

  // The slash redirect answers a slashless page path with a 307 to the
  // slash form keeping the query, never under /_emdash or file paths.
  const port = await freePort();
  const server = await startProductionEmDash({ deadlineMs: DEV_BOOT_DEADLINE_MS, projectPath: projectDir, port, localId: "emdash-src" });
  try {
    const redirected = await fetch(server.origin + "/locations/north-town?utm=x", { redirect: "manual" });
    expect(redirected.status).toBe(307);
    expect(redirected.headers.get("location")).toBe("/locations/north-town/?utm=x");
    expect(redirected.headers.get("cache-control") ?? "").not.toContain("max-age");
    const slashed = await fetch(server.origin + "/locations/north-town/", { redirect: "manual" });
    expect(slashed.status).toBe(200);
    const api = await fetch(server.origin + "/_emdash/api/content/locations", { redirect: "manual" });
    expect(api.status).toBe(401);
    expect(api.headers.get("content-type")).toContain("application/json");
    const file = await fetch(server.origin + "/og-image.jpg", { redirect: "manual" });
    expect(file.status).toBe(200);
  } finally {
    await server.stop();
  }

  // A menu item an editor adds as a page reference resolves its href under
  // the carried policy: the slash form, like a seeded custom URL.
  const local = await startLocalEmDash({ deadlineMs: DEV_BOOT_DEADLINE_MS, projectPath: projectDir, port: await freePort(), localId: "emdash-src" });
  try {
    const bypass = await fetch(local.origin + "/_emdash/api/setup/dev-bypass?token=1");
    const bypassBody = await bypass.json() as { data?: { token?: string } };
    const token = bypassBody.data?.token;
    expect(typeof token).toBe("string");
    const northEntry = await fetch(local.origin + "/_emdash/api/content/locations/north-town", {
      headers: { Authorization: "Bearer " + String(token) },
    });
    const northBody = await northEntry.json() as { data?: { item?: { translation_group?: string; translationGroup?: string; id?: string } } };
    const reference = northBody.data?.item?.translation_group ?? northBody.data?.item?.translationGroup ?? northBody.data?.item?.id;
    expect(typeof reference).toBe("string");
    const created = await fetch(local.origin + "/_emdash/api/menus/primary/items", {
      method: "POST",
      headers: { Authorization: "Bearer " + String(token), "Content-Type": "application/json" },
      body: JSON.stringify({ type: "collection", label: "Editor Pick", referenceCollection: "locations", referenceId: reference }),
    });
    expect(created.status).toBe(201);
    const page = await fetch(local.origin + "/");
    const editorHrefs = parse(await page.text()).querySelectorAll("a")
      .filter((link) => link.text.trim() === "Editor Pick")
      .map((link) => link.getAttribute("href"));
    expect([...new Set(editorHrefs)]).toEqual(["/locations/north-town/"]);
  } finally {
    await local.stop();
  }
}, 600000);

// static-head-and-urls criterion 2: a static build whose titles are
// meta.title alone (no site suffix) converts to exactly those titles on a
// collection route and a kept storefront route, with crawl parity.
test("bare static titles convert unchanged on collection and kept static routes", async () => {
  const projectDir = await setupFilledProject({
    beforeConvert: (projectDir) => {
      const suffix = " | Fixture Site";
      for (const rel of htmlFiles(path.join(projectDir, "dist"))) {
        const file = path.join(projectDir, "dist", ...rel.split("/"));
        const html = readFileSync(file, "utf8");
        writeFileSync(file, html.replace(/<title>([^<]*)<\/title>/, (_all, title: string) => {
          return "<title>" + (title.endsWith(suffix) ? title.slice(0, -suffix.length) : title) + "</title>";
        }));
      }
      const dataDirs = [
        path.join(projectDir, "src", "data", "pages"),
        path.join(projectDir, "src", "data", "locations"),
        path.join(projectDir, "src", "data", "products"),
        path.join(projectDir, "src", "data", "categories"),
      ];
      for (const dir of dataDirs) {
        if (!existsSync(dir)) continue;
        for (const name of readdirSync(dir)) {
          if (!name.endsWith(".json")) continue;
          const file = path.join(dir, name);
          const doc = JSON.parse(readFileSync(file, "utf8")) as { meta?: { title?: string } };
          if (typeof doc.meta?.title === "string" && doc.meta.title.endsWith(suffix)) {
            doc.meta.title = doc.meta.title.slice(0, -suffix.length);
            writeFileSync(file, JSON.stringify(doc, null, 2) + "\n");
          }
        }
      }
      // Strip the suffix from the dist titles a second time: the fixture's
      // rendered titles carry the suffix twice (meta.title itself ends with
      // it), so one strip leaves rendered equal to the new meta.title plus
      // the suffix — the suffixed form, not the bare one this test builds.
      for (const rel of htmlFiles(path.join(projectDir, "dist"))) {
        const file = path.join(projectDir, "dist", ...rel.split("/"));
        const html = readFileSync(file, "utf8");
        writeFileSync(file, html.replace(/<title>([^<]*)<\/title>/, (_all, title: string) => {
          return "<title>" + (title.endsWith(suffix) ? title.slice(0, -suffix.length) : title) + "</title>";
        }));
      }
    },
  });

  const staticBuild = JSON.parse(
    readFileSync(path.join(projectDir, "src", "emdash", "static-build.json"), "utf8"),
  ) as { title_form?: string };
  expect(staticBuild.title_form).toBe("bare");

  const result = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(result.out).not.toContain("FAILED");
  expect(result.exitCode).toBe(0);
  const report = JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".compare-report.json"), "utf8")) as { issues: unknown[] };
  expect(report.issues).toEqual([]);

  // Collection route: the EmDash title is the bare meta.title, no suffix.
  const north = readFileSync(path.join(projectDir, "dist-emdash", "locations", "north-town.html"), "utf8");
  expect(north).toContain("<title>North Town</title>");
  expect(north).not.toContain("North Town | Fixture Site</title>");
  // Kept storefront route: rewriteStaticRoute drops the suffix under the bare flag.
  const product = readFileSync(path.join(projectDir, "dist-emdash", "products", "widget-a.html"), "utf8");
  expect(product).toContain("<title>Widget A</title>");
  expect(product).not.toContain("Widget A | Fixture Site</title>");
}, 600000);

// check.repair F4: a noindex retained storefront page keeps its noindex
// decision through conversion — robots parity in the crawl and exclusion
// from the sitemap. The /products/widget-a page is the fixture's retained
// static route (a static-routes.json row), the surface F4 proved broken.
test("a noindex retained storefront page keeps robots parity and leaves the sitemap", async () => {
  const projectDir = await setupFilledProject({
    beforeConvert: (projectDir) => {
      const file = path.join(projectDir, "dist", "products", "widget-a.html");
      const html = readFileSync(file, "utf8");
      // The valid static noindex form the sitemap-shape gate requires:
      // robots noindex with no canonical at all.
      expect(html).toContain('<link rel="canonical"');
      writeFileSync(
        file,
        html
          .replace(/<link rel="canonical"[^>]*>/, "")
          .replace("</title>", '</title><meta name="robots" content="noindex, follow">'),
      );
    },
  });

  const result = run(CRAWL_COMPARE, ["--project", projectDir]);
  expect(result.exitCode).toBe(0);
  const report = JSON.parse(readFileSync(path.join(projectDir, "dist-emdash", ".compare-report.json"), "utf8")) as { issues: unknown[] };
  expect(report.issues).toEqual([]);

  const sitemap = readFileSync(path.join(projectDir, "dist-emdash", "sitemap.xml"), "utf8");
  expect(sitemap).not.toContain("/products/widget-a");

  // The crawled retained page carries robots noindex and no canonical —
  // the valid static noindex form, not a canonical pinned beside it.
  const product = readFileSync(path.join(projectDir, "dist-emdash", "products", "widget-a.html"), "utf8");
  expect(product).toContain('<meta name="robots" content="noindex"');
  expect(product).not.toContain('rel="canonical"');
}, 600000);

// static-head-and-urls criterion 2, refusal half: a static build mixing
// title forms stops at convert-fit naming the mixed pages.
test("a static build mixing title forms stops at convert-fit naming the pages", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const suffix = " | Fixture Site";
  // Only /about loses the suffix: one page bare, every other page suffixed.
  const about = path.join(projectDir, "dist", "about.html");
  const html = readFileSync(about, "utf8");
  writeFileSync(about, html.replace(/<title>([^<]*)<\/title>/, (_all, title: string) => {
    return "<title>" + (title.endsWith(suffix) ? title.slice(0, -suffix.length) : title) + "</title>";
  }));
  const profile = run(WRITE_PROFILE, conversionArgs(projectDir));
  expect(profile.exitCode).not.toBe(0);
  expect(profile.out).toContain("/about");
  expect(profile.out).toContain("TITLE_FORM");
  expect(profile.out).toContain("/locations/north-town");
}, 120000);
