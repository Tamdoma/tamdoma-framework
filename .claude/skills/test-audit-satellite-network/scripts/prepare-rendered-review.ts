#!/usr/bin/env bun
// Rendered-review prep (satellite-review design.md, "Review manifest"; plan D4/D5).
// Reads the ledger plus config, then resumes or recaptures:
// 08-review/request.json carries the requirements fingerprint; a
// matching rerun skips captureSite entirely and emits the unfinished units'
// handoffs under the next free round, while a mismatch recaptures every site
// through captureSite (the shared helper apply-review-repair reuses for
// recapture). Either way the review manifest holds every affected unit and
// batch-lane.ts create runs with phase network-rendered-review and worker
// test-rendered-satellite-batch.
//
// Usage: bun .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts <network_id>
// Test seam: SATELLITE_REVIEW_CAPTURE_STUB=1 skips the browser launch and
// static server (captureSite writes deterministic stub captures). The real
// BROWSER_UNAVAILABLE path is untouched by the stub.

import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { dump, load as loadYaml } from "js-yaml";
import {
  sha256,
  stableJsonForHash,
} from "../../../hooks/infrastructure/hash-canonical";
import { networkArtifactRoot } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import { affectedSites } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import {
  readNetworkLedger,
  readSatelliteConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import {
  closeBrowser,
  type IsolatedBrowser,
  launchIsolatedBrowser,
} from "../../_shared/libraries/page-measure.mjs";
import { repoRoot, resolveRepoPathField } from "../../_shared/libraries/repo-paths/index";
import { buildRecordPath } from "../../_shared/libraries/build-record";
import {
  VARIETY_FINDINGS_FILENAME,
  VARIETY_SPEC_FILENAME,
  hashFileBytes,
  siteReviewPath,
  treeHashOrEmpty,
} from "../../_shared/libraries/satellite-review-records";
import { captureSite } from "../../_shared/libraries/satellite-site-capture";
import {
  SITE_PACKAGE_DIR,
  hasSitePackage,
  parseSitePackage,
} from "../../_shared/libraries/site-design";
import { writeJsonAtomic } from "../../_shared/libraries/atomic-write";
import {
  requestIdFor,
  unfinishedUnits,
} from "../../_shared/scripts/unit-outcomes";
import { resolveRendererVersion } from "../../dev-render-satellite/scripts/render-sites";
import {
  loadVariantModuleTable,
  type VariantModuleTable,
} from "../../dev-render-satellite/scripts/variant-assignment";

const UNITS_PER_BATCH = 10;
const REVIEW_DIR = "08-review";
const BATCH_LANE = ".claude/skills/_shared/scripts/batch-lane.ts";
// batch-lane requires worker log paths under a .spec/ logs-family pattern.
const LOG_DIR = ".spec/testing/logs/test-rendered-satellite-batch";

class PrepHalt extends Error {
  constructor(code: string, detail: string) {
    super(`HALT: ${code}: ${detail}`);
    this.name = "PrepHalt";
  }
}

const objectiveText = (networkId: string, sites: string[]): string =>
  [
    `# Rendered review: ${networkId}`,
    "",
    "Judge each assigned site against the injected rendered-satellite-review subroutine:",
    "P1 functional verdicts per captured page and P2 distinctness per shared page kind",
    "against the peer sites, then write site-review.json through the records module.",
    "",
    `Sites under review (${sites.length}): ${sites.join(", ")}`,
    "",
  ].join("\n");

const repoRooted = (absolutePath: string): string => {
  const root = repoRoot();
  if (!absolutePath.startsWith(root + path.sep)) {
    throw new PrepHalt("PATH_OUTSIDE_REPO", absolutePath);
  }
  return (
    "/" +
    absolutePath
      .slice(root.length + 1)
      .split(path.sep)
      .join("/")
  );
};

const FIT_REGROUP_CAP = 32;

// Runs batch-lane fit on the staged candidate assignments ahead of create,
// spawned with the same argv shape so refusals stay inspectable. A
// context-over-limit refusal names the batch to split: units in one batch
// share a group, so bisecting it keeps that invariant; rewrite the candidate
// file with renumbered ids and re-check. unit-over-limit, handoff-over-limit,
// line-over-page and every other failure remove the candidate and halt with
// stderr verbatim; 32 refusals without a clean fit is the hard cap.
export function fitRegroup(
  fitArgs: string[],
  batches: { batch_id: number; unit_ids: string[] }[],
  assignmentsPath: string,
): { batch_id: number; unit_ids: string[] }[] {
  let current = batches;
  for (let refusal = 1; ; refusal++) {
    const res = spawnSync(process.execPath, fitArgs, { encoding: "utf8" });
    if (res.status === 0) return current;
    const err = res.stderr ?? "";
    const m = /reason=context-over-limit\s.*batch=(\S+)/.exec(err);
    const batch = m === null ? undefined : current.find((b) => String(b.batch_id) === m[1]);
    if (m !== null && batch !== undefined && batch.unit_ids.length > 1 && refusal <= FIT_REGROUP_CAP) {
      const mid = Math.ceil(batch.unit_ids.length / 2);
      current = current.flatMap((b) =>
        b === batch
          ? [
              { batch_id: b.batch_id, unit_ids: b.unit_ids.slice(0, mid) },
              { batch_id: b.batch_id, unit_ids: b.unit_ids.slice(mid) },
            ]
          : [b],
      );
      current.forEach((b, i) => {
        b.batch_id = i + 1;
      });
      writeFileSync(assignmentsPath, dump({ batches: current }, { lineWidth: 160, noRefs: true }));
      continue;
    }
    rmSync(assignmentsPath, { force: true });
    process.stderr.write(err);
    if (m !== null && refusal > FIT_REGROUP_CAP) {
      throw new PrepHalt("BATCH_FIT_LOOP", "fit still refuses after " + String(FIT_REGROUP_CAP) + " regroups");
    }
    const why = m === null
      ? "fit refused: " + err.trim()
      : batch === undefined
        ? "context-over-limit names unknown batch " + m[1]
        : "batch " + m[1] + " cannot be split smaller";
    throw new PrepHalt("BATCH_FIT_REFUSED", why);
  }
}

interface ReviewUnit {
  unit_id: string;
  unit_type: "site";
  path: string;
  spec_path: string;
  pinned_modules: {
    renderer_version: string;
    // Pooled sites pin the frozen slot table; package sites carry none —
    // there is no module table to pin (renderer-package-cutover D10).
    modules: Record<string, string[]>;
  };
  review_only?: true;
}

interface ManifestFile {
  blueprint?: unknown;
  output_dir?: unknown;
  units: unknown[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const loadManifestFile = (filePath: string): ManifestFile | null => {
  if (!existsSync(filePath)) return null;
  const value: unknown = loadYaml(readFileSync(filePath, "utf8"));
  if (!isRecord(value) || !Array.isArray(value.units)) return null;
  return {
    blueprint: value.blueprint,
    output_dir: value.output_dir,
    units: value.units,
  };
};

const readStoredRequest = (
  filePath: string,
): { request_id: string; requirements_fingerprint: string } | null => {
  if (!existsSync(filePath)) return null;
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
  if (
    !isRecord(value) ||
    typeof value.request_id !== "string" ||
    typeof value.requirements_fingerprint !== "string"
  ) {
    return null;
  }
  return {
    request_id: value.request_id,
    requirements_fingerprint: value.requirements_fingerprint,
  };
};

// Capture contract version: bumped when the capture set or measured shapes
// change so a stored request under the old contract recaptures instead of
// resuming (phone-chrome-fit D8: 2 adds phone header captures and the
// extended menu-open shape; review-profile-teeth: 3 adds the measured
// design_profile block on default captures; satellite-review-pinned-modules:
// 4 adds the per-site pinned module handoff; network-variety-review: 5 adds
// the designed-network all-sites fingerprint and peer captures).
const CAPTURE_CONTRACT_VERSION = "5";

// The request fingerprint hashes the capture inputs: the affected site set
// plus each site's build record bytes, dist tree, and sitemap bytes. A rerun
// where all of these match resumes the request and never recaptures.
const captureManifestPath = (siteRoot: string): string =>
  path.join(siteRoot, REVIEW_DIR, "capture", "manifest.json");

const requirementsFingerprint = async (
  networkId: string,
  siteIds: string[],
  allSites: { siteId: string; siteRoot: string }[],
  designRevision: ReadonlyMap<string, number> | null,
): Promise<string> => {
  // network-variety-review (plan D1/D3): a designed network fingerprints
  // every config site — peer captures are request inputs — plus the variety
  // marker; an undesigned network keeps the open-sites-only payload so a
  // stored request under it still resumes.
  const sites =
    designRevision === null
      ? await Promise.all(
          allSites.map(async ({ siteId, siteRoot }) => ({
            site_id: siteId,
            build_record_hash: await hashFileBytes(buildRecordPath(siteRoot)),
            dist_tree_hash: await treeHashOrEmpty(
              path.join(siteRoot, "07-build", "dist"),
            ),
            sitemap_hash: await hashFileBytes(
              path.join(siteRoot, "03-ia", "sitemap.json"),
            ),
          })),
        )
      : await Promise.all(
          allSites.map(async ({ siteId, siteRoot }) => {
            const recordPath = buildRecordPath(siteRoot);
            const sitemapPath = path.join(siteRoot, "03-ia", "sitemap.json");
            const manifestPath = captureManifestPath(siteRoot);
            return {
              site_id: siteId,
              revision: designRevision.get(siteId) ?? null,
              build_record_hash: existsSync(recordPath)
                ? await hashFileBytes(recordPath)
                : null,
              dist_tree_hash: await treeHashOrEmpty(
                path.join(siteRoot, "07-build", "dist"),
              ),
              sitemap_hash: existsSync(sitemapPath)
                ? await hashFileBytes(sitemapPath)
                : null,
              capture_manifest_hash: existsSync(manifestPath)
                ? await hashFileBytes(manifestPath)
                : null,
            };
          }),
        );
  return sha256(
    stableJsonForHash({
      network_id: networkId,
      site_ids: siteIds,
      capture_contract: CAPTURE_CONTRACT_VERSION,
      sites,
      ...(designRevision === null ? {} : { homepage_variety: true }),
    }),
  );
};

// A peer capture stays valid while its manifest parses and still records the
// live build record and dist tree; anything else is recaptured from disk
// (plan D18).
const peerCaptureCurrent = async (siteRoot: string): Promise<boolean> => {
  const manifestPath = captureManifestPath(siteRoot);
  if (!existsSync(manifestPath)) return false;
  let manifest: unknown;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch {
    return false;
  }
  if (!isRecord(manifest)) return false;
  const recordPath = buildRecordPath(siteRoot);
  return (
    typeof manifest.dist_tree_hash === "string" &&
    typeof manifest.build_record_hash === "string" &&
    manifest.dist_tree_hash ===
      (await treeHashOrEmpty(path.join(siteRoot, "07-build", "dist"))) &&
    existsSync(recordPath) &&
    manifest.build_record_hash === (await hashFileBytes(recordPath))
  );
};

const VARIETY_UNIT_ID = "homepage-variety";

// The request-manifest unit (plan D3): outdir-relative artifact path and the
// same repo-rooted spec_path unitFor emits for sites — unit-outcomes
// fingerprints spec_path under the repo root, so the request must name the
// path the emit form carries. review_only once a findings file exists: the
// same live-flag rule unitFor applies to site units.
const varietyUnit = (
  reviewDir: string,
  manifestRel: string,
): Record<string, unknown> => ({
  unit_id: VARIETY_UNIT_ID,
  unit_type: VARIETY_UNIT_ID,
  path: `${REVIEW_DIR}/${VARIETY_FINDINGS_FILENAME}`,
  spec_path: `${manifestRel}/${REVIEW_DIR}/${VARIETY_SPEC_FILENAME}`,
  ...(existsSync(path.join(reviewDir, VARIETY_FINDINGS_FILENAME))
    ? { review_only: true }
    : {}),
});

const VARIETY_SPEC_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["_schema_version", "network_id", "sites"],
  properties: {
    _schema_version: { const: "1.0.0" },
    network_id: { type: "string", minLength: 1 },
    sites: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["site_id", "capture_manifest_path"],
        properties: {
          site_id: { type: "string", minLength: 1 },
          capture_manifest_path: { type: "string", minLength: 1 },
        },
      },
    },
  },
};

// The next free round: handoffs are named rendered-review-r<N>-b<M>.json and
// prior rounds' files are never rewritten, so the resume round follows the
// highest N already on disk.
const nextRound = (handoffDir: string): string => {
  const max = existsSync(handoffDir)
    ? readdirSync(handoffDir).reduce((highest, name) => {
        const match = /^rendered-review-r(\d+)-b\d+\.json$/.exec(name);
        return match === null ? highest : Math.max(highest, Number(match[1]));
      }, 0)
    : 0;
  return String(max + 1);
};

export async function prepareRenderedReview(
  networkId: string,
  handoffPath?: string,
): Promise<{ units: number; handoffs: string[]; siteIds: string[] }> {
  const prepLog: PrepLogTarget | null = handoffPath === undefined
    ? null
    : initializePrepLog(handoffPath);
  const networkRoot = networkArtifactRoot(networkId);
  const [ledger, config] = await Promise.all([
    readNetworkLedger(networkId),
    readSatelliteConfig(networkId),
  ]);
  const siteIds = affectedSites(ledger, config);

  const planned = siteIds.map((siteId) => ({
    siteId,
    siteRoot: path.join(networkRoot, siteId),
  }));

  // network-variety-review (plan D1/D3): every config site, in config order.
  // Sites outside the affected set are peers — comparison inputs the prep
  // captures but never emits units for — present only when some site carries
  // a homepage design.
  const allSites = config.sites.map((site) => ({
    siteId: site.site_id,
    siteRoot: path.join(networkRoot, site.site_id),
  }));
  const plannedIds = new Set(siteIds);
  const peers = allSites.filter((site) => !plannedIds.has(site.siteId));
  const designRevision = new Map(
    allSites
      .filter(({ siteRoot }) => hasSitePackage(siteRoot))
      .map(({ siteId, siteRoot }): [string, number] => [
        siteId,
        parseSitePackage(
          readFileSync(
            path.join(siteRoot, SITE_PACKAGE_DIR, "manifest.json"),
            "utf8",
          ),
        ).revision,
      ]),
  );
  const anyDesigned = designRevision.size > 0;

  // D2: every site's pinned renderer resolves up front (the same call
  // apply-review-repair makes) so each unit carries that version's frozen
  // module table; resolved on both fresh and resume paths because emitUnits
  // re-derives the field.
  const pinnedBySite = new Map(
    await Promise.all(
      planned.map(
        async ({ siteId, siteRoot }): Promise<
          [string, { version: string; table: VariantModuleTable }]
        > => {
          const version = await resolveRendererVersion({ siteRoot, siteId });
          // A package site resolves no pooled table; its unit emits modules {}.
          const table = hasSitePackage(siteRoot)
            ? { header_nav: [], hero: [], hierarchy: [], columns: [], footer: [] }
            : loadVariantModuleTable(version);
          return [siteId, { version, table }];
        },
      ),
    ),
  );

  const reviewDir = path.join(networkRoot, REVIEW_DIR);
  const manifestRel = `seo/satellite-network/${networkId}`;
  const manifestPath = path.join(reviewDir, "review-manifest.yaml");
  const dispatchManifestPath = path.join(reviewDir, "_dispatch-manifest.yaml");
  const handoffDir = path.join(reviewDir, "handoffs");
  // The request record sits beside the manifest, not inside handoffs/: every
  // *.json under handoffs/ is a dispatchable handoff to directory consumers.
  const requestPath = path.join(reviewDir, "request.json");

  const unitFor = (siteId: string, siteRoot: string): ReviewUnit => {
    const pinned = pinnedBySite.get(siteId) as {
      version: string;
      table: VariantModuleTable;
    };
    return {
      unit_id: siteId,
      unit_type: "site",
      path: `${siteId}/08-review/site-review.json`,
      spec_path: `${manifestRel}/${siteId}/08-review/capture/manifest.json`,
      pinned_modules: {
        renderer_version: pinned.version,
        modules: hasSitePackage(siteRoot)
          ? {}
          : {
              header_nav: [...pinned.table.header_nav],
              hero: [...pinned.table.hero],
              columns: [...pinned.table.columns],
              footer: [...pinned.table.footer],
            },
      },
      ...(existsSync(siteReviewPath(siteRoot)) ? { review_only: true } : {}),
    };
  };

  // resume ⇔ a stored request whose fingerprint still matches the inputs on
  // disk and whose request_id still fingerprints the stored manifest.
  const fingerprint = await requirementsFingerprint(
    networkId,
    siteIds,
    allSites,
    anyDesigned ? designRevision : null,
  );
  const storedRequest = readStoredRequest(requestPath);
  const storedManifest = loadManifestFile(manifestPath);
  const resume =
    storedManifest !== null &&
    storedRequest !== null &&
    storedRequest.requirements_fingerprint === fingerprint &&
    storedRequest.request_id === requestIdFor(storedManifest);

  let units: unknown[];
  if (resume) {
    // The stored manifest is the request record: outcomes were filed under its
    // fingerprint, so it is kept byte-identical. Capture is skipped entirely.
    units = storedManifest.units;
  } else {
    const stub = process.env.SATELLITE_REVIEW_CAPTURE_STUB === "1";
    const browser: IsolatedBrowser | null = stub
      ? null
      : await launchIsolatedBrowser();
    try {
      for (const { siteRoot } of planned) {
        await captureSite(siteRoot, browser);
      }
      // Peer captures (plan D1/D18): a designed network captures every other
      // config site once; a manifest still bound to the live build record and
      // dist tree is reused, a stale or missing one is recaptured, and a peer
      // that cannot be captured propagates captureSite's own halt naming it.
      if (anyDesigned) {
        for (const { siteRoot } of peers) {
          if (await peerCaptureCurrent(siteRoot)) continue;
          await captureSite(siteRoot, browser);
        }
      }
    } finally {
      if (browser !== null) await closeBrowser(browser);
    }
    units = planned.map(({ siteId, siteRoot }) => unitFor(siteId, siteRoot));
    await mkdir(reviewDir, { recursive: true });
    if (anyDesigned) {
      // The variety spec binds the unit to the capture set just written:
      // every config site in order, manifest paths relative to the network
      // root (plan D14).
      const specPath = path.join(reviewDir, VARIETY_SPEC_FILENAME);
      await writeJsonAtomic(
        specPath,
        {
          _schema_version: "1.0.0",
          network_id: networkId,
          sites: allSites.map(({ siteId }) => ({
            site_id: siteId,
            capture_manifest_path: `${siteId}/${REVIEW_DIR}/capture/manifest.json`,
          })),
        },
        VARIETY_SPEC_JSON_SCHEMA,
      );
      units = [...units, varietyUnit(reviewDir, manifestRel)];
    }
    await writeFile(
      manifestPath,
      dump(
        {
          blueprint: "satellite-network-v2",
          output_dir: `/${manifestRel}`,
          units_per_batch: UNITS_PER_BATCH,
          units,
        },
        { lineWidth: 160, noRefs: true },
      ),
    );
  }

  // Query every request unit, including outcomes completed in earlier rounds.
  const unfinished = resume
    ? unfinishedUnits(reviewDir, storedManifest)
    : null;
  // The emit set mirrors the request manifest: the variety unit is rebuilt
  // like the request's (same shape, live review_only flag), site units are
  // rebuilt with live review_only flags on resume, then everything filters to
  // unfinished ids. An emit set differing from the request's routes through
  // _dispatch-manifest.yaml.
  const emitUnits = units
    .map((unit) => {
      if (!isRecord(unit) || typeof unit.unit_id !== "string") return unit;
      if (unit.unit_type === VARIETY_UNIT_ID) {
        return varietyUnit(reviewDir, manifestRel);
      }
      if (
        resume &&
        unit.unit_type === "site" &&
        plannedIds.has(unit.unit_id)
      ) {
        return unitFor(unit.unit_id, path.join(networkRoot, unit.unit_id));
      }
      return unit;
    })
    .filter(
      (unit): unit is { unit_id: string } =>
        unfinished === null ||
        (isRecord(unit) &&
          typeof unit.unit_id === "string" &&
          unfinished.has(unit.unit_id)),
    );

  await mkdir(handoffDir, { recursive: true });
  writeFileSync(
    requestPath,
    `${JSON.stringify(
      {
        request_id: requestIdFor({
          blueprint: "satellite-network-v2",
          output_dir: `/${manifestRel}`,
          units,
        }),
        requirements_fingerprint: resume
          ? fingerprint
          : await requirementsFingerprint(networkId, siteIds, allSites, anyDesigned ? designRevision : null),
      },
      null,
      2,
    )}\n`,
  );

  // finish writes the dispatch log at the handoff's outputs.log_path on every
  // successful return — including the early zero-work return — as a log-facts
  // contract log. Its inventory is the surviving request surface: the
  // candidate artifact set filtered by existsSync, all literal repo paths.
  const finish = async (
    units: number,
    handoffs: string[],
  ): Promise<{ units: number; handoffs: string[]; siteIds: string[] }> => {
    if (prepLog !== null) {
      await writePrepLog(prepLog, networkId, { units, handoffs, siteIds });
    }
    return { units, handoffs, siteIds };
  };

  if (emitUnits.length === 0) {
    return finish(0, []);
  }

  // create consumes the narrowest honest manifest: when the emit set differs
  // from the request manifest's units, a per-round dispatch manifest carries
  // them (with live review_only flags) so batch-lane's partition check passes.
  // Its request pointer keeps outcomes under the unchanged full request.
  const emitManifestPath =
    JSON.stringify(emitUnits) === JSON.stringify(units)
      ? manifestPath
      : dispatchManifestPath;
  if (emitManifestPath === dispatchManifestPath) {
    await writeFile(
      dispatchManifestPath,
      dump(
        {
          blueprint: "satellite-network-v2",
          request_manifest_path: repoRooted(manifestPath),
          output_dir: `/${manifestRel}`,
          units_per_batch: UNITS_PER_BATCH,
          units: emitUnits,
        },
        { lineWidth: 160, noRefs: true },
      ),
    );
  } else {
    rmSync(dispatchManifestPath, { force: true });
  }
  const round = nextRound(handoffDir);

  const assignmentsPath = path.join(reviewDir, "_batch-assignments.yaml");
  // The canonical assignments publish only once: candidates stage at the
  // sibling path, fit/regroup rewrites the candidate, and the file that passed
  // fit is renamed over the canonical path. A refusal removes the candidate and
  // leaves any previously published assignments untouched.
  const candidatePath = path.join(reviewDir, "_batch-assignments.candidate.yaml");
  let batches = Array.from(
    { length: Math.ceil(emitUnits.length / UNITS_PER_BATCH) },
    (_, index) => ({
      batch_id: index + 1,
      unit_ids: emitUnits
        .slice(index * UNITS_PER_BATCH, (index + 1) * UNITS_PER_BATCH)
        .map((unit) => unit.unit_id),
    }),
  );
  await writeFile(
    candidatePath,
    dump({ batches }, { lineWidth: 160, noRefs: true }),
  );

  const objectivePath = path.join(reviewDir, "review-objective.md");
  await writeFile(objectivePath, objectiveText(networkId, siteIds));

  batches = fitRegroup(
    [
      BATCH_LANE,
      "fit",
      repoRooted(emitManifestPath),
      repoRooted(candidatePath),
      "test-rendered-satellite-batch",
      "--objective",
      repoRooted(objectivePath),
      "--log-dir",
      LOG_DIR,
      "--phase",
      "network-rendered-review",
      "--id-prefix",
      "rendered-review",
      "--round",
      round,
    ],
    batches,
    candidatePath,
  );
  renameSync(candidatePath, assignmentsPath);

  const out = execFileSync(
    process.execPath,
    [
      BATCH_LANE,
      "create",
      repoRooted(emitManifestPath),
      repoRooted(assignmentsPath),
      repoRooted(handoffDir),
      "rendered-review",
      round,
      repoRooted(objectivePath),
      LOG_DIR,
      "network-rendered-review",
      "test-rendered-satellite-batch",
    ],
    { encoding: "utf8" },
  );
  const handoffs = out
    .trim()
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.endsWith(".json"));

  return finish(emitUnits.length, handoffs);
}

interface PrepLogTarget {
  skill: string;
  logPath: string;
  handoffId: string | null;
}

const initializePrepLog = (handoffPath: string): PrepLogTarget | null => {
  let handoff: unknown;
  try {
    handoff = JSON.parse(readFileSync(resolveRepoPathField(handoffPath), "utf8"));
  } catch (error) {
    throw new PrepHalt(
      "INVALID_PREP_HANDOFF",
      `${handoffPath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const logField =
    isRecord(handoff) && isRecord(handoff.outputs)
      ? handoff.outputs.log_path
      : undefined;
  const logPath: string | null = typeof logField === "string" && logField !== ""
    ? resolveRepoPathField(logField)
    : null;
  if (logPath !== null) {
    rmSync(logPath, { force: true });
  }
  const skill =
    isRecord(handoff) && typeof handoff.skill === "string" && handoff.skill !== ""
      ? handoff.skill
      : null;
  if (skill === null) {
    throw new PrepHalt("INVALID_PREP_HANDOFF", `${handoffPath}: missing skill`);
  }
  return logPath === null ? null : {
    skill,
    logPath,
    handoffId: isRecord(handoff) && typeof handoff.id === "string" ? handoff.id : null,
  };
};

// The script-side review-prep log: written only on a successful run, at the
// handoff's outputs.log_path, as a log-facts contract log (skill/result/
// coverage/inventory frontmatter over a JSON stamp line) so the worker writes
// no second log. Same shape as verify-rendered-review's gate log; the skill
// name comes from the handoff so the dispatch-context skill check passes.
const writePrepLog = async (
  { skill, logPath, handoffId }: PrepLogTarget,
  networkId: string,
  outcome: { units: number; handoffs: string[]; siteIds: string[] },
): Promise<void> => {
  const networkRoot = networkArtifactRoot(networkId);
  const reviewDir = path.join(networkRoot, REVIEW_DIR);
  // The surviving request surface: each affected site's capture manifest,
  // the request record and its emitted artifacts, then this run's handoffs.
  // existsSync keeps only what is on disk after the run (a drained resume
  // emits nothing and lists only the existing artifacts); every entry is a
  // literal repo-rooted path, never a pattern, because obligationSatisfied
  // checks each entry with fs.existsSync.
  const inventory = [
    ...outcome.siteIds.map((siteId) =>
      path.join(networkRoot, siteId, REVIEW_DIR, "capture", "manifest.json"),
    ),
    path.join(reviewDir, VARIETY_SPEC_FILENAME),
    path.join(reviewDir, VARIETY_FINDINGS_FILENAME),
    path.join(reviewDir, "review-manifest.yaml"),
    path.join(reviewDir, "request.json"),
    path.join(reviewDir, "_batch-assignments.yaml"),
    path.join(reviewDir, "review-objective.md"),
    path.join(reviewDir, "_dispatch-manifest.yaml"),
  ]
    .filter((filePath) => existsSync(filePath))
    .map((filePath) => repoRooted(filePath))
    .concat(outcome.handoffs.map((filePath) => repoRooted(filePath)));
  await mkdir(path.dirname(logPath), { recursive: true });
  await writeFile(
    logPath,
    "---\n"
      + "skill: " + skill + "\n"
      + "result: DONE\n"
      + "coverage: complete\n"
      + "inventory:\n"
      + inventory.map((entry) => "  - " + JSON.stringify(entry) + "\n").join("")
      + "---\n"
      + JSON.stringify({
        status: "completed",
        phase: "review-prep",
        handoff_id: handoffId,
        units: outcome.units,
        handoffs: outcome.handoffs.length,
      }) + "\n",
  );
};

const main = async (): Promise<void> => {
  const [networkId, handoffPath] = process.argv.slice(2);
  if (!networkId) {
    process.stderr.write("usage: prepare-rendered-review.ts <network_id> [<handoff_path>]\n");
    process.exit(2);
  }
  const { units, handoffs } = await prepareRenderedReview(networkId, handoffPath);
  process.stdout.write(`units=${units} handoffs=${handoffs.length}\n`);
  for (const handoff of handoffs) process.stdout.write(`${handoff}\n`);
};

if (import.meta.main) {
  main().catch((error) => {
    process.stderr.write(
      (error instanceof Error ? error.message : String(error)) + "\n",
    );
    process.exit(1);
  });
}
