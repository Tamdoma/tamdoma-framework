#!/usr/bin/env bun

// finished-site-review plan D2 + review-capture-by-unit: light-measure
// every route published in <dist_root>/.build-origin.json at 360, pick the
// looked-at routes by the unit rules — each (page file, composition
// template) unit's smallest member set shows every (section name, declared
// state) pair in structure_signature — and capture only those at 360 and
// 1440 as scrolled tiles into --out (tile PNGs + measured JSON +
// capture-manifest.json). dist_root comes from the test-verify handoff's
// inputs only; project_path falls back through the producer handoff
// (image-slot-coverage candidate ordering). DIST_ROOT_* codes are the
// dist-dir.js contract; SITE_REVIEW_CAPTURE_STUB=1 skips the browser.
// The handoff's design inputs key render-key carry: a looked-at page is
// judged again only while its render key is unchanged.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  assertSiteDistRoot,
  captureFinishedSite,
  SiteCaptureHalt,
  type CaptureManifest,
} from "../../_shared/libraries/finished-site-review/site-capture";
import { resolveRepoPathField } from "../../_shared/libraries/repo-paths";
import {
  closeBrowser,
  launchIsolatedBrowser,
  type IsolatedBrowser,
} from "../../_shared/libraries/page-measure.mjs";

const fail = (code: string, message: string): never => {
  process.stderr.write(`${code}: ${message}\n`);
  process.exit(1);
};

const parseArgs = (argv: string[]): { handoff: string; out: string; measureCards: boolean } => {
  if (argv.includes("--dist-dir")) {
    return fail(
      "DIST_ROOT_LEGACY_FLAG",
      "--dist-dir is not accepted; pass --dist-root <abs-path>",
    );
  }
  const values = new Map<string, string>();
  let measureCards = true;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--no-card-measure") {
      measureCards = false;
      continue;
    }
    if (argv[i] === "--handoff" || argv[i] === "--out") {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) {
        return fail("USAGE", `${argv[i]} requires a value`);
      }
      values.set(argv[i], value);
      i += 1;
    }
  }
  const handoff = values.get("--handoff");
  const out = values.get("--out");
  if (handoff === undefined) return fail("USAGE", "--handoff <path> is required");
  if (out === undefined) return fail("USAGE", "--out <dir> is required");
  return { handoff, out, measureCards };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const stringField = (record: Record<string, unknown>, key: string): string => {
  const value = record[key];
  return typeof value === "string" ? value : "";
};

const readJsonObject = (filePath: string): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(readFileSync(filePath, "utf8"));
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
};

// Minimal image-slot-coverage handoff ordering: test-verify inputs first,
// then producer inputs.project_path, outputs.project_path, inputs.output_path.
const resolveProjectPath = (
  handoff: Record<string, unknown>,
  producer: Record<string, unknown>,
): string => {
  const inputs = isRecord(handoff.inputs) ? handoff.inputs : {};
  const producerInputs = isRecord(producer.inputs) ? producer.inputs : {};
  const producerOutputs = isRecord(producer.outputs) ? producer.outputs : {};
  const candidates = [
    stringField(inputs, "project_path"),
    stringField(producerInputs, "project_path"),
    stringField(producerOutputs, "project_path"),
    stringField(producerInputs, "output_path"),
  ];
  for (const candidate of candidates) {
    if (candidate.length === 0) continue;
    const absolute = resolveRepoPathField(candidate);
    if (existsSync(absolute)) return absolute;
  }
  return "";
};

const main = async (): Promise<void> => {
  const args = parseArgs(process.argv.slice(2));

  const handoffPath = resolveRepoPathField(args.handoff);
  const handoff = readJsonObject(handoffPath);
  if (handoff === null) {
    return fail("HANDOFF_INVALID", `${handoffPath} must be a JSON object`);
  }
  const inputs = isRecord(handoff.inputs) ? handoff.inputs : {};

  const receivedDistRoot = stringField(inputs, "dist_root");
  if (receivedDistRoot.length === 0) {
    return fail("DIST_ROOT_MISSING", "no inputs.dist_root supplied");
  }
  const distRoot = resolveRepoPathField(receivedDistRoot);

  const phaseHandoffPath = stringField(inputs, "phase_handoff_path");
  const producer =
    phaseHandoffPath.length > 0
      ? (readJsonObject(resolveRepoPathField(phaseHandoffPath)) ?? {})
      : {};
  const projectPath = resolveProjectPath(handoff, producer);

  const check = assertSiteDistRoot(projectPath, distRoot);
  if ("error" in check) {
    return fail(check.error.code, check.error.message);
  }

  const outDir = path.resolve(args.out);
  const designInputs: string[] = [
    "component_library_path",
    "page_mockups_path",
    "composition_maps_path",
    "design_system_path",
    "writer_content_path",
  ]
    .map((key: string): string => stringField(inputs, key))
    .filter((value: string): boolean => value.length > 0)
    .map((value: string): string => resolveRepoPathField(value))
    .concat(import.meta.path, path.join(import.meta.dir, "..", "subroutines", "verify", "finished-site-review.md"));
  const stub = process.env.SITE_REVIEW_CAPTURE_STUB === "1";
  const browser: IsolatedBrowser | null = stub
    ? null
    : await launchIsolatedBrowser();
  // Composition maps feed the selection engine; an undeclared or absent
  // path takes the no-compositions path.
  const compositionMapsInput = stringField(inputs, "composition_maps_path");
  const compositionMapsPath = compositionMapsInput.length === 0 ? undefined : resolveRepoPathField(compositionMapsInput);
  let manifest: CaptureManifest;
  try {
    manifest = await captureFinishedSite({
      distRoot: check.distRoot,
      projectPath,
      outDir,
      browser,
      dependsOn: designInputs,
      measureCards: args.measureCards,
      ...(compositionMapsPath === undefined ? {} : { compositionMapsPath }),
    });
  } finally {
    if (browser !== null) await closeBrowser(browser);
  }
  const manifestPath = path.join(outDir, "capture-manifest.json");
  const carried = manifest.routes.filter((route) => route.reused).length;
  const light = manifest.total_routes - manifest.routes.length;
  process.stdout.write(
    `CAPTURED ${manifestPath} ${manifest.routes.length} fresh=${manifest.routes.length - carried} carried=${carried} light=${light}\n`,
  );
};

main().catch((error: unknown) => {
  if (error instanceof SiteCaptureHalt) {
    process.stderr.write(`${error.message}\n`);
  } else {
    process.stderr.write(
      `CAPTURE_FAILED: ${error instanceof Error ? error.message : String(error)}\n`,
    );
  }
  process.exit(1);
});
