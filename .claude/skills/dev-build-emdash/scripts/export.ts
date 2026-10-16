#!/usr/bin/env bun
/**
 * export.ts -- export the filled local site to a .emdash package.
 *
 * Usage:
 *   bun scripts/export.ts --project <path> [--evidence-dir <path>]
 *
 * Starts the converted project with startLocalEmDash (localId emdash-src),
 * signs in through GET /_emdash/api/setup/dev-bypass?token=1 (token stays
 * in memory, never printed), runs
 * `bunx emdash site export --url <local> --output .emdash/site-package.emdash --json`
 * (cwd = project, dev token in the child env only), and writes
 * conversion-receipt.json to the evidence dir (default
 * <project>/.emdash; pass the deliverables dir in production) with
 * packageDigest, every convert step's recorded result plus the
 * site-export command, whole-run started_at/ended_at/run_seconds
 * (first step's start through export end), written_paths (every
 * committed project path the conversion wrote, from the U4/U6 reports)
 * and removed_paths (committed paths write-profile deleted, persisted
 * to .emdash/removed-paths.json).
 *
 * Failure codes: USAGE. Anything else is EXPORT_FAILED.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import net from "node:net";
import path from "node:path";
import { startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";
import { toSchemaSlug } from "../../dev-build-astro/kit/emdash/schema-slug";
import { existingRouteIsSsr, STATIC_FAMILIES } from "./lib/route-families";
import { readRemovedPaths, readStepRecords, recordStep, type StepRecord } from "./lib/step-record";

const POLL_TIMEOUT_MS = 180000;
const POLL_INTERVAL_MS = 2000;
const PACKAGE_REL = path.join(".emdash", "site-package.emdash");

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
  evidenceDir: string | null;
}

export type ConversionStep = StepRecord;

export interface ConversionReceipt {
  packageDigest: string;
  packagePath: string;
  steps: ConversionStep[];
  started_at: string;
  ended_at: string;
  run_seconds: number;
  written_paths: string[];
  removed_paths: string[];
}

function parseArgs(argv: string[]): Args {
  const args: Args = { project: "", evidenceDir: null };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    const next = argv[i + 1] as string | undefined;
    if ((flag === "--project" || flag === "--evidence-dir") && next !== undefined && !next.startsWith("--")) {
      if (flag === "--project") args.project = next;
      else args.evidenceDir = next;
      i++;
    } else if (flag.startsWith("--project=")) {
      args.project = flag.slice("--project=".length);
    } else if (flag.startsWith("--evidence-dir=")) {
      args.evidenceDir = flag.slice("--evidence-dir=".length);
    } else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  if (args.project === "") throw new CodedError("USAGE", "required: --project <path>");
  return args;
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

async function pollOrigin(origin: string): Promise<void> {
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  for (;;) {
    try {
      await fetch(origin + "/");
      return;
    } catch {
      // not up yet
    }
    if (Date.now() > deadline) throw new CodedError("EXPORT_FAILED", "local server never answered at " + origin);
    await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Explicit D8 list of committed paths the conversion writes, from the U4/U6
 * reports. Static entries are filtered by existence; family routes, offer
 * routes and block components are scanned so per-project additions stay
 * covered. Gitignored outputs (.emdash/*, dist-static/, dist-emdash/) are
 * never listed. Note: page-entry-map.json is included although the U6
 * report feeds only entry-ids.json, because fill-local writes it to the
 * project root, it is not gitignored, and the sitemap gate reads it there.
 */
export function computeWrittenPaths(projectPath: string): string[] {
  const rels: string[] = [
    "astro.config.mjs",
    "package.json",
    "bun.lock",
    ".gitignore",
    path.join("src", "worker.ts"),
    path.join("src", "middleware.ts"),
    path.join("src", "live.config.ts"),
    path.join("src", "layouts", "BaseLayout.astro"),
    path.join("src", "components", "Sections.astro"),
    path.join("src", "components", "Header.astro"),
    path.join("src", "components", "MobileNav.astro"),
    path.join("src", "components", "Footer.astro"),
    path.join("src", "emdash", "adapters.ts"),
    path.join("src", "emdash", "local-dev.ts"),
    path.join("src", "emdash", "schema-slug.ts"),
    path.join("src", "emdash", "sitemap-builder.ts"),
    path.join("src", "emdash", "site-settings.ts"),
    path.join("src", "emdash", "worker-redirects.ts"),
    path.join("src", "emdash", "security-headers.json"),
    path.join("src", "emdash", "canonical-host.json"),
    path.join("src", "emdash", "csp-policy.json"),
    path.join("src", "pages", "index.astro"),
    path.join("src", "pages", "404.astro"),
    path.join("src", "pages", "sitemap.xml.ts"),
    path.join("src", "pages", "sitemap-[collection].xml.ts"),
    path.join("src", "pages", "[slug].astro"),
    path.join("seed", "seed.json"),
    path.join("src", "emdash", "static-routes.json"),
    path.join("src", "emdash", "worker-redirects.json"),
    path.join("src", "emdash", "block-registry.ts"),
    path.join("src", "emdash", "redirect-sources.json"),
    path.join("src", "emdash", "entry-ids.json"),
    "page-entry-map.json",
  ];
  // The conversion writes a family's entry route when build-seed lists its
  // collection, and the storefront families (products/categories) stay
  // data-rendered but their route files are rewritten, so both belong in the
  // list. Before build-seed has run there is no seed to read: then every dir
  // whose entry route is not kept SSR counts, because a kept SSR route is
  // never written.
  const seedCollections = readSeedCollections(projectPath);
  const pagesDir = path.join(projectPath, "src", "pages");
  if (existsSync(pagesDir)) {
    for (const entry of readdirSync(pagesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const dir = entry.name;
      const familyRoute = path.join("src", "pages", dir, "[slug].astro");
      const familyRouteAbs = path.join(projectPath, familyRoute);
      const familyWritten = existsSync(familyRouteAbs) && (seedCollections === null
        ? !existingRouteIsSsr(familyRouteAbs)
        : seedHasCollection(seedCollections, dir) || STATIC_FAMILIES.has(dir));
      if (familyWritten) rels.push(familyRoute);
      if (STATIC_FAMILIES.has(dir)) continue;
      const variantRoute = path.join("src", "pages", dir, "v", "[variant].astro");
      if (existsSync(path.join(projectPath, variantRoute))) {
        rels.push(variantRoute);
        const offerRoute = path.join("src", "pages", dir + ".astro");
        if (existsSync(path.join(projectPath, offerRoute))) rels.push(offerRoute);
      }
    }
  }
  const blocksDir = path.join(projectPath, "src", "components", "blocks");
  if (existsSync(blocksDir)) {
    for (const file of readdirSync(blocksDir)) {
      if (file.endsWith(".astro")) rels.push(path.join("src", "components", "blocks", file));
    }
  }
  const found = rels.filter((rel) => existsSync(path.join(projectPath, rel)));
  return [...new Set(found.map((rel) => rel.split(path.sep).join("/")))].sort();
}

/** seed/seed.json collection slugs, or null before build-seed wrote the seed. */
function readSeedCollections(projectPath: string): Set<string> | null {
  const seedPath = path.join(projectPath, "seed", "seed.json");
  if (!existsSync(seedPath)) return null;
  const seed = JSON.parse(readFileSync(seedPath, "utf8")) as { collections?: Array<{ slug?: unknown }> };
  const slugs = new Set<string>();
  for (const collection of seed.collections ?? []) {
    if (typeof collection.slug === "string") slugs.add(collection.slug);
  }
  return slugs;
}

/** True when the seed holds a collection for this src/pages directory. */
function seedHasCollection(seedSlugs: ReadonlySet<string>, dir: string): boolean {
  try {
    return seedSlugs.has(toSchemaSlug(dir));
  } catch {
    // No schema slug can carry this directory name, so it is no family.
    return false;
  }
}

async function main(): Promise<void> {
  const startedAt = new Date().toISOString();
  const args = parseArgs(process.argv.slice(2));
  const projectPath = path.resolve(args.project);
  if (!existsSync(projectPath)) throw new CodedError("EXPORT_FAILED", "project not found: " + projectPath);
  const evidenceDir = args.evidenceDir === null ? path.join(projectPath, ".emdash") : path.resolve(args.evidenceDir);

  const port = await freePort();
  const server = await startLocalEmDash({ projectPath, port, localId: "emdash-src" });
  const origin = server.origin;
  try {
    await pollOrigin(origin);
    const bypassRes = await fetch(origin + "/_emdash/api/setup/dev-bypass?token=1");
    const bypassText = await bypassRes.text();
    if (!bypassRes.ok) throw new CodedError("EXPORT_FAILED", "dev-bypass status " + String(bypassRes.status) + ": " + bypassText.slice(0, 500));
    const bypass = JSON.parse(bypassText) as unknown;
    const token = isRecord(bypass) && isRecord(bypass["data"]) && typeof bypass["data"]["token"] === "string"
      ? (bypass["data"]["token"] as string)
      : "";
    if (token === "") throw new CodedError("EXPORT_FAILED", "dev-bypass returned no token");

    const argv = [process.execPath, "x", "emdash", "site", "export", "--url", origin, "--output", PACKAGE_REL, "--json"];
    const exportStartedAt = new Date().toISOString();
    const exportClockStart = Date.now();
    const proc = Bun.spawnSync(argv, {
      cwd: projectPath,
      stdout: "pipe",
      stderr: "pipe",
      env: { ...process.env, EMDASH_TOKEN: token },
    });
    const out = proc.stdout.toString();
    const err = proc.stderr.toString();
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(out) as unknown;
    } catch {
      throw new CodedError("EXPORT_FAILED", "site export exited " + String(proc.exitCode) + " with non-JSON stdout: " + (out + "\n" + err).slice(-800));
    }
    if (proc.exitCode !== 0 || !isRecord(parsed) || typeof parsed["packageDigest"] !== "string") {
      const detail = isRecord(parsed) && isRecord(parsed["error"]) ? JSON.stringify(parsed["error"]).slice(0, 500) : out.slice(-500);
      throw new CodedError("EXPORT_FAILED", "site export exited " + String(proc.exitCode) + ": " + detail);
    }
    const packageDigest = parsed["packageDigest"] as string;
    if (!existsSync(path.join(projectPath, PACKAGE_REL))) throw new CodedError("EXPORT_FAILED", "export ok but package missing at " + PACKAGE_REL);

    const endedAt = new Date().toISOString();
    const priorSteps = readStepRecords(projectPath);
    // Whole-run window: first recorded step's start through export end.
    // started_at is the same instant so run_seconds equals
    // ended_at - started_at for any consumer.
    const runStartMs = Math.min(Date.parse(startedAt), ...priorSteps.map((s) => Date.parse(s.started_at)));
    const receipt: ConversionReceipt = {
      packageDigest,
      packagePath: PACKAGE_REL.split(path.sep).join("/"),
      steps: [...priorSteps, { name: "site-export", exit_code: proc.exitCode ?? 0, argv, started_at: exportStartedAt, seconds: (Date.now() - exportClockStart) / 1000 }],
      started_at: new Date(runStartMs).toISOString(),
      ended_at: endedAt,
      run_seconds: (Date.parse(endedAt) - runStartMs) / 1000,
      written_paths: computeWrittenPaths(projectPath),
      removed_paths: readRemovedPaths(projectPath),
    };
    await mkdir(evidenceDir, { recursive: true });
    await writeFile(path.join(evidenceDir, "conversion-receipt.json"), JSON.stringify(receipt, null, 2) + "\n");
    console.log("export: ok digest=" + packageDigest + " paths=" + String(receipt.written_paths.length));
  } finally {
    await server.stop();
  }
}

if (import.meta.main) {
  try {
    await recordStep("export", main);
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("EXPORT_FAILED: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}
