#!/usr/bin/env bun
/**
 * One-shot technical pack writer for the spine slice host (leaf
 * coverage-page-inventory, plan D9).
 *
 * Materializes a technical-seo pack for fixture-heating.test inside a
 * workspace: the recorded Robert export is copied under .temp/, rewritten to
 * the slice host, then the real build-page-inventory.ts mapper merges a true
 * page_inventory into a fresh findings.json, which is delivered to
 * .spec/shared/deliverables/seo/technical-seo-audit/<host>/.
 *
 * page_inventory.crawl_root embeds the workspace-absolute crawl path, so the
 * pack bytes differ per workspace; <consumer> tokenization covers that at
 * record/replay. Prints { pack_root, findings_sha256 } on stdout.
 *
 * Usage: bun build-slice-technical-pack.ts <workspaceRoot>
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..", "..", "..", "..", "..", "..");
const EXPORT_DIR = path.join(
  ROOT, ".claude", "skills", "test-audit-technical-seo", "kit", "fixtures", "internal-all-robert",
);
const MAPPER = path.join(
  ROOT, ".claude", "skills", "test-audit-technical-seo", "scripts", "build-page-inventory.ts",
);
const SITE = "fixture-heating.test";
const PACK_ROOT = ".spec/shared/deliverables/seo/technical-seo-audit/" + SITE;

function fail(msg: string): never {
  throw new Error("build-slice-technical-pack: " + msg);
}

const args = process.argv.slice(2);
if (args.length !== 1) fail("usage: bun build-slice-technical-pack.ts <workspaceRoot>");
const workspaceRoot = path.resolve(args[0]);

const tempRoot = path.join(workspaceRoot, ".temp", "slice-tech-pack");
const crawlDir = path.join(tempRoot, "crawl");
fs.rmSync(tempRoot, { recursive: true, force: true });
fs.cpSync(EXPORT_DIR, crawlDir, { recursive: true });

const manifestPath = path.join(crawlDir, "manifest.json");
const crawlManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
const sourceHost = new URL(crawlManifest.site as string).hostname;
if (typeof crawlManifest.site === "string") crawlManifest.site = "https://" + SITE + "/";
if (typeof crawlManifest.site_slug === "string") crawlManifest.site_slug = SITE;
if (typeof crawlManifest.site_url === "string") crawlManifest.site_url = "https://" + SITE + "/";
fs.writeFileSync(manifestPath, JSON.stringify(crawlManifest, null, 2) + "\n", "utf8");

const csvPath = path.join(crawlDir, "raw", "internal_all.csv");
fs.writeFileSync(csvPath, fs.readFileSync(csvPath, "utf8").split(sourceHost).join(SITE), "utf8");

const findingsPath = path.join(tempRoot, "findings.json");
fs.writeFileSync(
  findingsPath,
  JSON.stringify({ findings: [], provenance: { target_host: SITE } }, null, 2) + "\n",
  "utf8",
);

const mapper = spawnSync(
  "bun",
  [MAPPER, "--manifest-path", manifestPath, "--findings-path", findingsPath],
  { encoding: "utf8" },
);
if (mapper.status !== 0) fail("build-page-inventory.ts failed: " + mapper.stderr.trim());
const summary = JSON.parse(mapper.stdout.trim()) as { outcome?: unknown };
if (summary.outcome !== "merged") fail("build-page-inventory.ts did not merge a page_inventory: " + mapper.stdout.trim());

const packDir = path.join(workspaceRoot, PACK_ROOT);
fs.mkdirSync(packDir, { recursive: true });
const delivered = path.join(packDir, "findings.json");
fs.copyFileSync(findingsPath, delivered);

const findings_sha256 = createHash("sha256").update(fs.readFileSync(delivered)).digest("hex");
console.log(JSON.stringify({ pack_root: PACK_ROOT, findings_sha256 }));
