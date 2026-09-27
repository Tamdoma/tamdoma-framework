#!/usr/bin/env bun

// Brief 4 end-to-end proof: real astro build (class strategy), real anonymizer
// pipeline, real per-site audit, real deploy preflight, and both negatives.
// Run from repo root: bun .claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts

import { spawn, spawnSync } from "node:child_process";
import { createServer, type Server } from "node:http";
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import { runPipelineFromParts } from "../scripts/run-pipeline";
import { AnonymizerHaltError } from "../libraries/halt";
import type { NetworkConfig } from "../libraries/contracts";
import { listFiles } from "../../_shared/libraries/tree-hash";
import { runPerSite, type AuditHandoff } from "../../test-audit-satellite-network/scripts/audit-core";
import { assertBuildFresh } from "../../dev-cf-pages-deploy/subroutines/validation/preflight/index";
import { DeployHalt } from "../../dev-cf-pages-deploy/scripts/libraries/halt-codes";
import { repoRoot } from "../../_shared/libraries/repo-paths";

const REPO = repoRoot();
const FIXTURE_DIR = path.join(REPO, ".claude/skills/dev-anonymize-dom/test/_fixtures/scoped-style");
const BROWSER_CORE = path.join(REPO, ".claude/browser-core/scripts/browser-core.mjs");
const TEMP_ROOT = path.join(REPO, ".temp/dev-anonymize-dom-tests/legacy-scoped-style");
const SITE_ID = "site-1";
const NETWORK_ID = "legacy-scoped-style-2026-q2";
const OP_TIMEOUT_MS = 30000;
const LAUNCH_TIMEOUT_MS = 15000;

process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION ||= "12.0.0";
process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION ||= "12.0";

type CaseResult = { name: string; status: "pass" | "fail"; detail?: string };

const results: CaseResult[] = [];

const pass = (name: string): void => {
  results.push({ name, status: "pass" });
  process.stdout.write(`PASS ${name}\n`);
};

const fail = (name: string, error: unknown): never => {
  const detail = error instanceof Error ? error.message : String(error);
  results.push({ name, status: "fail", detail });
  process.stdout.write(`FAIL ${name}: ${detail}\n`);
  process.stderr.write(`run-legacy-scoped-style failed at case: ${name}\n`);
  process.exit(1);
};

const assertCase = (name: string, condition: boolean, detail: string): void => {
  if (!condition) fail(name, new Error(detail));
};

// ---------------------------------------------------------------------------
// Astro fixture build
// ---------------------------------------------------------------------------

const runAstroBuild = async (configName: string, outDir: string): Promise<void> => {
  await mkdir(outDir, { recursive: true });
  const astroBin = path.join(REPO, "node_modules", ".bin", "astro");
  if (!existsSync(astroBin)) throw new Error("astro binary missing: run `bun install` in the repo root so the pinned astro dev dependency is available");
  const result = spawnSync(
    astroBin,
    ["build", "--root", FIXTURE_DIR, "--config", configName, "--outDir", outDir],
    { cwd: REPO, encoding: "utf8", timeout: 120000 },
  );
  // astro regenerates the ungitignored .astro/ cache inside the fixture dir on every build
  await rm(path.join(FIXTURE_DIR, ".astro"), { recursive: true, force: true });
  if (result.status !== 0) {
    throw new Error(`astro build (${configName}) exited ${result.status}: ${(result.stderr || result.stdout || "").trim().slice(-400)}`);
  }
};

// ---------------------------------------------------------------------------
// Dist preparation: semantic carrier classes required by the audit's static
// contrast carrier check, plus audit-required companion files written before
// the pipeline so output_dist_hash covers them.
// ---------------------------------------------------------------------------

const addClassToken = (html: string, tag: string, token: string): string => {
  const pattern = new RegExp(`<${tag}(?=[\\s>])[^>]*>`, "g");
  const matches = html.match(pattern) ?? [];
  if (matches.length !== 1) throw new Error(`expected exactly one <${tag}> tag, found ${matches.length}`);
  const tagText = matches[0];
  const updated = /class="/.test(tagText)
    ? tagText.replace(/class="([^"]*)"/, `class="$1 ${token}"`)
    : tagText.replace(`<${tag}`, `<${tag} class="${token}"`);
  return html.replace(tagText, updated);
};

const injectCarrierClasses = async (indexPath: string): Promise<void> => {
  let html = await readFile(indexPath, "utf8");
  for (const [tag, token] of [
    ["body", "bg-surface-base"],
    ["h1", "text-role-heading"],
    ["h2", "text-role-heading"],
    ["p", "text-role-body"],
    ["a", "text-role-link"],
  ] as Array<[string, string]>) {
    html = addClassToken(html, tag, token);
  }
  await writeFile(indexPath, html);
};

const prepareSiteDist = async (siteRoot: string, buildOutDir: string): Promise<string> => {
  const distPath = path.join(siteRoot, "07-build", "dist");
  await rm(siteRoot, { recursive: true, force: true });
  await mkdir(distPath, { recursive: true });
  await cp(buildOutDir, distPath, { recursive: true });
  await injectCarrierClasses(path.join(distPath, "index.html"));
  // real pipeline requires the canonical astro asset dir to exist even when the
  // build inlined every stylesheet (no _astro emitted for this fixture)
  await mkdir(path.join(distPath, "_astro"), { recursive: true });
  await writeFile(path.join(distPath, "robots.txt"), "User-agent: *\nAllow: /\n");
  await writeFile(path.join(distPath, "sitemap.xml"), "<urlset><url><loc>/</loc></url></urlset>");
  await writeFile(path.join(distPath, "logo.jpg"), "fixture image");
  return distPath;
};

// ---------------------------------------------------------------------------
// Anonymizer pipeline
// ---------------------------------------------------------------------------

const anonymizerConfig = (root: string): NetworkConfig => ({
  structural_similarity_threshold: 0.6,
  class_hash_length: 8,
  asset_dir_prefix_format: "_a-<site-hash>",
  reversibility_map_emit: false,
  dom_permutation_enabled: false,
  network_filename_ledger_path: path.join(root, "network-filename-ledger.json"),
  idempotency_exclusion_extra: [],
});

const walkDistText = async (distPath: string): Promise<Array<{ file: string; text: string }>> =>
  Promise.all(
    (await listFiles(distPath, [])).map(async (filePath) => ({
      file: path.relative(distPath, filePath).split(path.sep).join("/"),
      text: await readFile(filePath, "utf8"),
    })),
  );

const countDataAstro = async (distPath: string): Promise<number> =>
  (await walkDistText(distPath)).filter(({ text }) => text.includes("data-astro")).length;

const classTokensOf = (html: string): Set<string> =>
  new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap((m) => (m[1] ?? "").split(/\s+/).filter(Boolean)));

const selectorClassTokens = (css: string): string[] => {
  const tokens: string[] = [];
  postcss.parse(css).walkRules((rule) => {
    selectorParser((selectors) => {
      selectors.walkClasses((node) => tokens.push(node.value));
    }).processSync(rule.selector);
  });
  return tokens;
};

const linkedStylesheets = (distPath: string, htmlPath: string, html: string): string[] =>
  [...html.matchAll(/<link[^>]+>/gi)]
    .map((m) => m[0])
    .filter((tag) => /rel=["'][^"']*stylesheet/i.test(tag))
    .flatMap((tag) => {
      const href = /href=["']([^"']+)["']/i.exec(tag)?.[1];
      if (!href || /^[a-z][a-z0-9+.-]*:/i.test(href)) return [];
      const resolved = href.startsWith("/")
        ? path.resolve(distPath, href.slice(1).split(/[?#]/)[0])
        : path.resolve(path.dirname(htmlPath), href.split(/[?#]/)[0]);
      return resolved.startsWith(distPath) && existsSync(resolved) ? [resolved] : [];
    });

const assertSelectorCoverage = async (distPath: string): Promise<void> => {
  const htmlFiles = (await listFiles(distPath, [])).filter((filePath) => filePath.endsWith(".html"));
  for (const htmlPath of htmlFiles) {
    const html = await readFile(htmlPath, "utf8");
    const elementClasses = classTokensOf(html);
    const inlineCss = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1] ?? "");
    const linkedCss = await Promise.all(linkedStylesheets(distPath, htmlPath, html).map((filePath) => readFile(filePath, "utf8")));
    const missing = selectorClassTokens([...inlineCss, ...linkedCss].join("\n")).filter((token) => !elementClasses.has(token));
    if (missing.length > 0) {
      throw new Error(`${path.relative(distPath, htmlPath)} selector classes without matching element: ${missing.join(",")}`);
    }
  }
};

// ---------------------------------------------------------------------------
// Audit site root (legacy contract) — runner-side inputs only; dist untouched.
// ---------------------------------------------------------------------------

const writeJson = async (filePath: string, value: object): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
};

const writeAuditSite = async (siteRoot: string): Promise<void> => {
  await writeJson(path.join(siteRoot, "01-persona", "persona.json"), {
    site_id: SITE_ID,
    archetype: `archetype-${SITE_ID}`,
    voice_seed: `voice-${SITE_ID}`,
  });
  await writeJson(path.join(siteRoot, "03-ia", "sitemap.json"), {
    pages: [{ slug: "home", url_path: "/", page_kind: "home" }],
  });
  await writeJson(path.join(siteRoot, "04-content", "link-plan.json"), {
    schema_version: "0.1.0",
    site_id: SITE_ID,
    mode: "production",
    generated_at: "2026-05-10T00:00:00.000Z",
    client_url: "https://client.example/",
    total_pages: 1,
    anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
    pages: [{
      slug: "home",
      page_kind: "home",
      client_link: { url: "https://client.example/", anchor_type: "branded", anchor_text: "Client", position: "footer" },
      cross_links: [],
    }],
  });
  await writeJson(path.join(siteRoot, "04-content", "dilutors.json"), {
    urls: [{ url: "https://dilutor.example/", status: 200, live: true }],
  });
  // The per-site audit shingles only weave-manifest pages; derive the slugs
  // from the built dist with the same rule the audit applies.
  const distDir = path.join(siteRoot, "07-build", "dist");
  let manifestSlugs = ["index"];
  if (existsSync(distDir)) {
    const htmlFiles = (await listFiles(distDir, [])).filter((file) => file.endsWith(".html"));
    if (htmlFiles.length > 0) {
      manifestSlugs = [...new Set(htmlFiles.map((file) => {
        const relative = path.relative(distDir, file).split(path.sep).join("/").replace(/\/index\.html$/, "").replace(/\.html$/, "");
        return relative === "index" || relative.length === 0 ? "index" : relative;
      }))];
    }
  }
  await writeJson(path.join(siteRoot, "04-content", "weave-manifest.json"), {
    _schema_version: "1.0.0",
    site_id: SITE_ID,
    placed_dilutor_urls: [],
    pages: manifestSlugs.map((slug) => ({ slug })),
  });
  await writeJson(path.join(siteRoot, "05-design-system", "chosen-ds.json"), {
    design_system_slug: `ds-${SITE_ID}`,
  });
  await writeFile(
    path.join(siteRoot, "05-design-system", "tokens.yaml"),
    [
      'meta:',
      '  theme_mode: "light"',
      'semantic:',
      '  colors:',
      '    light:',
      '      surface:',
      '        base: "#ffffff"',
      '        card: "#f5f5f5"',
      '        elevated: "#eeeeee"',
      '      text:',
      '        primary: "#111111"',
      '        secondary: "#222222"',
      '        muted: "#444444"',
      '        inverse: "#111111"',
      '      brand:',
      '        accent: "#005577"',
      '        accentHover: "#003344"',
      '        onAccent: "#ffffff"',
      '      surface_foreground:',
      '        base: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }',
      '        card: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }',
      '        elevated: { body: "text.primary", heading: "text.primary", muted: "text.muted", link: "brand.accent", inverse: "text.inverse" }',
      '',
    ].join("\n"),
  );
  await writeJson(path.join(siteRoot, "06-images", "image-manifest.json"), {
    slots: [{ path: "07-build/dist/logo.jpg", exif_stripped: true }],
  });
  await writeJson(path.join(siteRoot, "exiftool-recorded.json"), [
    { SourceFile: path.join(siteRoot, "07-build", "dist", "logo.jpg") },
  ]);
  await writeJson(path.join(siteRoot, "lighthouse-recorded.json"), {
    pages: [{ path: "index", scores: { performance: 100, seo: 100, accessibility: 100, best_practices: 100 } }],
  });
  await writeJson(path.join(siteRoot, "contrast-recorded.json"), {
    pages: [{
      path: "index",
      scheme: "light",
      records: [{
        selector: "p",
        excerpt: "Fixture text",
        foreground: "rgb(17, 17, 17)",
        fontSizePx: 16,
        fontWeight: 400,
        opacity: 1,
        backgrounds: [{ selector: "body", color: "rgb(255, 255, 255)", image: "none", opacity: 1 }],
      }],
    }],
  });
};

const auditConfigPath = (): string => path.join(TEMP_ROOT, "audit-network-config.json");
const auditLedgerPath = (): string => path.join(TEMP_ROOT, "audit-ledger.json");

const writeAuditInputs = async (): Promise<void> => {
  await writeJson(auditConfigPath(), {
    _schema_version: "0.3.0",
    network_id: NETWORK_ID,
    cross_site_content_overlap_threshold: 1,
    url_slug_jaccard_threshold: 1,
    dom_structural_similarity_threshold: 1,
    banned_word_threshold_per_1k_words: 0.5,
    sentence_length_variance_min: 0.35,
    sentence_length_variance_max: 0.85,
    lighthouse_floors: { performance: 85, seo: 90, accessibility: 90, best_practices: 90 },
    lighthouse_sample_size_per_site: 8,
    sitemap_lastmod_band_days_min: 30,
    sitemap_lastmod_band_days_max: 90,
    dilutor_liveness_concurrency: 4,
    network_comparison_min_sites: 2,
  });
  // The anonymizer output is a legacy-contract build: the audit resolves the
  // contract from the ledger, so the fixture ledger must declare 0.3.0.
  await writeJson(auditLedgerPath(), {
    _schema_version: "0.3.0",
    network_id: NETWORK_ID,
    config_hash: "fixture",
    current_state: "building",
    created_at: "2026-05-09T00:00:00.000Z",
    updated_at: "2026-05-09T00:00:00.000Z",
    sites: [{
      site_id: SITE_ID,
      site_type: "partner_business",
      current_state: "built",
      artifact_root: `seo/satellite-network/${NETWORK_ID}/${SITE_ID}`,
      domain: null,
      drip_state: "pending",
      drip_last_run_ts: null,
      last_updated_at: "2026-05-09T00:00:00.000Z"
    }],
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  });
};

const perSiteHandoff = (siteRoot: string): AuditHandoff => ({
  $schema: "handoff-v1",
  inputs: {
    mode: "per-site",
    site_id: SITE_ID,
    network_id: NETWORK_ID,
    site_root: siteRoot,
    network_config_path: auditConfigPath(),
    ledger_path: auditLedgerPath(),
    lighthouse_recorded_output: path.join(siteRoot, "lighthouse-recorded.json"),
    contrast_recorded_output: path.join(siteRoot, "contrast-recorded.json"),
    exiftool_recorded_output: path.join(siteRoot, "exiftool-recorded.json"),
  },
  outputs: { log_path: path.join(siteRoot, "08-audit.log.json") },
});

// ---------------------------------------------------------------------------
// Browser-core: one headless launch, one tab per served dist copy.
// ---------------------------------------------------------------------------

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const serveDist = (distPath: string): Promise<{ server: Server; port: number }> => {
  const root = path.resolve(distPath);
  const server = createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    const filePath = path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
    if (!(filePath === root || filePath.startsWith(`${root}${path.sep}`)) || !existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "content-type": MIME[path.extname(filePath).toLowerCase()] ?? "application/octet-stream" });
    res.end(readFileSync(filePath));
  });
  return new Promise((resolvePromise, rejectPromise) => {
    server.once("error", rejectPromise);
    server.listen(0, "127.0.0.1", () => resolvePromise({ server, port: (server.address() as { port: number }).port }));
  });
};

const probePath = (name: string): string | undefined => {
  const result = spawnSync("which", [name], { encoding: "utf8" });
  if (result.status !== 0) return undefined;
  return result.stdout.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
};

const resolveBrowserBinary = (): string | null => {
  const override = process.env.CDP_BROWSER_BINARY?.trim() || process.env.CHROME_PATH?.trim();
  if (override) return existsSync(override) ? override : null;
  for (const name of ["google-chrome-stable", "google-chrome", "chromium", "chromium-browser", "brave-browser", "microsoft-edge"]) {
    const found = probePath(name);
    if (found) return found;
  }
  return null;
};

const bc = (runtimeDir: string, args: string[]): Promise<{ status: number; stdout: string; stderr: string }> =>
  new Promise((resolvePromise) => {
    const child = spawn(process.execPath, [BROWSER_CORE, ...args], {
      env: { ...process.env, BROWSER_CORE_RUNTIME_DIR: runtimeDir, BROWSER_CORE_QUIET: "1" },
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Buffer) => { stdout += chunk; });
    child.stderr.on("data", (chunk: Buffer) => { stderr += chunk; });
    const timer = setTimeout(() => { try { child.kill("SIGKILL"); } catch { /* already exited */ } }, OP_TIMEOUT_MS);
    child.on("error", (error) => { clearTimeout(timer); resolvePromise({ status: 1, stdout, stderr: stderr + String(error) }); });
    child.on("close", (code) => { clearTimeout(timer); resolvePromise({ status: code ?? 1, stdout, stderr }); });
  });

const bcOk = async (runtimeDir: string, args: string[]): Promise<string> => {
  const result = await bc(runtimeDir, args);
  if (result.status !== 0) {
    throw new Error(`browser-core ${args[0]} failed: ${(result.stderr || result.stdout || `exit ${result.status}`).trim()}`);
  }
  return result.stdout.trim();
};

const launchBrowser = async (binary: string, runtimeDir: string): Promise<{ child: ReturnType<typeof spawn>; port: number } | null> => {
  const profileDir = path.join(runtimeDir, "browser-profile");
  await mkdir(profileDir, { recursive: true });
  const child = spawn(binary, [
    "--headless=new", "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1",
    `--user-data-dir=${profileDir}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu",
    "about:blank",
  ], { stdio: "ignore" });
  const portFile = path.join(profileDir, "DevToolsActivePort");
  const deadline = Date.now() + LAUNCH_TIMEOUT_MS;
  let exited = false;
  child.on("exit", () => { exited = true; });
  while (Date.now() < deadline) {
    if (exited) break;
    if (existsSync(portFile)) {
      const lines = (await readFile(portFile, "utf8")).trim().split(/\r?\n/);
      if (lines[0] && lines[1]) {
        const pin = await bc(runtimeDir, ["--port", lines[0], "list_tabs"]);
        if (pin.status === 0) return { child, port: Number(lines[0]) };
        break;
      }
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
  }
  try { child.kill("SIGKILL"); } catch { /* already exited */ }
  return null;
};

const measureScopedCard = async (runtimeDir: string, port: number): Promise<{ className: string; letterSpacing: string }> => {
  const opened = await bcOk(runtimeDir, ["open_tab", "about:blank"]);
  const target = opened.match(/Opened new tab: (\S+)/)?.[1];
  if (!target) throw new Error(`open_tab did not return a target: ${opened}`);
  try {
    await bcOk(runtimeDir, ["navigate", target, `http://127.0.0.1:${port}/`]);
    const raw = await bcOk(runtimeDir, ["eval", target,
      "JSON.stringify((() => { const el = document.querySelector('article');"
      + " if (!el) return { className: null, letterSpacing: null };"
      + " return { className: el.className, letterSpacing: getComputedStyle(el).letterSpacing }; })())"]);
    return JSON.parse(raw) as { className: string; letterSpacing: string };
  } finally {
    await bc(runtimeDir, ["stop", target]);
  }
};

// ---------------------------------------------------------------------------
// Cases
// ---------------------------------------------------------------------------

const main = async (): Promise<void> => {
  await rm(TEMP_ROOT, { recursive: true, force: true });
  await mkdir(TEMP_ROOT, { recursive: true });
  await writeAuditInputs();

  // Case 1: class-strategy astro build
  const classBuildOut = path.join(TEMP_ROOT, "build-class");
  try {
    await runAstroBuild("astro.config.class.mjs", classBuildOut);
    pass("class-build");
  } catch (error) {
    fail("class-build", error);
  }

  // Case 2: zero data-astro anywhere in the class dist
  try {
    const offenders = await countDataAstro(classBuildOut);
    assertCase("class-build-no-data-astro", offenders === 0, `${offenders} files contain data-astro`);
    pass("class-build-no-data-astro");
  } catch (error) {
    fail("class-build-no-data-astro", error);
  }

  // Case 3: site dist prepared + pre-anonymization snapshot copy
  const siteRoot = path.join(TEMP_ROOT, "site");
  const preCopy = path.join(TEMP_ROOT, "snapshot-pre-anonymize");
  let distPath = path.join(siteRoot, "07-build", "dist");
  try {
    distPath = await prepareSiteDist(siteRoot, classBuildOut);
    await mkdir(preCopy, { recursive: true });
    await cp(distPath, preCopy, { recursive: true });
    pass("snapshot-pre-anonymize-copy");
  } catch (error) {
    fail("snapshot-pre-anonymize-copy", error);
  }

  // Case 4: real pipeline on the class dist resolves ok
  let outputDistHash = "";
  try {
    const result = await runPipelineFromParts(distPath, `seed-${SITE_ID}`, anonymizerConfig(TEMP_ROOT), SITE_ID, path.join(siteRoot, "07-build", "pipeline.log"));
    const summary = JSON.parse(await readFile(result.summaryPath, "utf8")) as { status: string };
    const report = JSON.parse(await readFile(result.reportPath, "utf8")) as { output_dist_hash: string };
    assertCase("pipeline-ok", result.status === "ok" && summary.status === "ok", `status=${result.status} summary=${summary.status}`);
    outputDistHash = report.output_dist_hash;
    if (!outputDistHash) throw new Error("report.output_dist_hash missing");
    pass("pipeline-ok");
  } catch (error) {
    fail("pipeline-ok", error);
  }

  // Case 5: every CSS selector class token appears on an element in the document
  try {
    await assertSelectorCoverage(distPath);
    pass("selector-coverage");
  } catch (error) {
    fail("selector-coverage", error);
  }

  // Case 6: browser-core computed letter-spacing 7px on both copies
  const runtimeDir = mkdtempSync(path.join(tmpdir(), "legacy-scoped-style-"));
  let serverPre: Server | undefined;
  let serverAnon: Server | undefined;
  let browser: { child: ReturnType<typeof spawn>; port: number } | null = null;
  try {
    const binary = resolveBrowserBinary();
    if (binary) browser = await launchBrowser(binary, runtimeDir);
    if (!browser) throw new Error("BROWSER_UNAVAILABLE: no Chrome-family binary found (CDP_BROWSER_BINARY/CHROME_PATH/PATH probe)");
    serverPre = (await serveDist(preCopy)).server;
    const prePort = (serverPre.address() as { port: number }).port;
    serverAnon = (await serveDist(distPath)).server;
    const anonPort = (serverAnon.address() as { port: number }).port;
    const pre = await measureScopedCard(runtimeDir, prePort);
    const anon = await measureScopedCard(runtimeDir, anonPort);
    assertCase("browser-letter-spacing", pre.className !== "" && pre.letterSpacing === "7px",
      `pre-anonymize letterSpacing=${pre.letterSpacing} class=${pre.className}`);
    assertCase("browser-letter-spacing", anon.letterSpacing === "7px",
      `anonymized letterSpacing=${anon.letterSpacing} class=${anon.className}`);
    pass("browser-letter-spacing");
  } catch (error) {
    fail("browser-letter-spacing", error);
  } finally {
    serverPre?.close();
    serverAnon?.close();
    await bc(runtimeDir, ["stop"]);
    if (browser) { try { browser.child.kill("SIGKILL"); } catch { /* already exited */ } }
    await rm(runtimeDir, { recursive: true, force: true });
  }

  // Case 7: audit site root + real runPerSite returns pass (generator marker included)
  try {
    await writeAuditSite(siteRoot);
    const readiness = await runPerSite(perSiteHandoff(siteRoot));
    assertCase("per-site-audit", readiness.overall_status === "pass", `overall_status=${readiness.overall_status}`);
    pass("per-site-audit");
  } catch (error) {
    fail("per-site-audit", error);
  }

  // Case 8: real assertBuildFresh accepts the recorded hash
  try {
    const hash = await assertBuildFresh(siteRoot, outputDistHash);
    assertCase("preflight-accept", hash === outputDistHash, `hash=${hash}`);
    pass("preflight-accept");
  } catch (error) {
    fail("preflight-accept", error);
  }

  // Case 9: flipping one byte in a dist copy halts with STALE_BUILD_DETECTED
  try {
    const staleRoot = path.join(TEMP_ROOT, "site-stale-copy");
    await rm(staleRoot, { recursive: true, force: true });
    await cp(path.join(siteRoot, "07-build"), path.join(staleRoot, "07-build"), { recursive: true });
    const indexPath = path.join(staleRoot, "07-build", "dist", "index.html");
    const bytes = await readFile(indexPath);
    bytes[0] = bytes[0] === 0x21 ? 0x20 : 0x21;
    await writeFile(indexPath, bytes);
    let code = "";
    try {
      await assertBuildFresh(staleRoot, outputDistHash);
    } catch (error) {
      code = error instanceof DeployHalt ? error.code : `unexpected:${error instanceof Error ? error.message : String(error)}`;
    }
    assertCase("preflight-stale-byte", code === "STALE_BUILD_DETECTED", `halt code=${code || "no halt"}`);
    pass("preflight-stale-byte");
  } catch (error) {
    fail("preflight-stale-byte", error);
  }

  // Case 10: default-strategy build halts the pipeline naming data-astro
  try {
    const defaultBuildOut = path.join(TEMP_ROOT, "build-default");
    await runAstroBuild("astro.config.default.mjs", defaultBuildOut);
    const defaultSiteRoot = path.join(TEMP_ROOT, "site-default");
    const defaultDist = await prepareSiteDist(defaultSiteRoot, defaultBuildOut);
    let context = "";
    let code = "";
    try {
      await runPipelineFromParts(defaultDist, `seed-${SITE_ID}`, anonymizerConfig(TEMP_ROOT), `${SITE_ID}-default`, path.join(defaultSiteRoot, "07-build", "pipeline.log"));
      code = "NO_HALT";
    } catch (error) {
      if (error instanceof AnonymizerHaltError) {
        code = error.errorCode;
        context = JSON.stringify(error.errorContext);
      } else {
        code = `unexpected:${error instanceof Error ? error.message : String(error)}`;
      }
    }
    const summaryExists = existsSync(path.join(defaultSiteRoot, "07-build", "anonymizer-summary.json"));
    assertCase("default-build-pipeline-halt", code !== "NO_HALT" && context.includes("data-astro") && !summaryExists,
      `code=${code} context=${context} summaryWritten=${summaryExists}`);
    pass("default-build-pipeline-halt");
  } catch (error) {
    fail("default-build-pipeline-halt", error);
  }

  process.stdout.write(`legacy-scoped-style: ${results.length} cases passed\n`);
};

await main();
