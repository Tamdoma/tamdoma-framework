#!/usr/bin/env bun
// Rendered-review prep (satellite-review design.md, "Review manifest"; plan D4/D5).
// Reads the ledger plus config, then resumes or recaptures:
// 08-review/request.json carries the requirements fingerprint; a
// matching rerun skips captureSite entirely and emits the unfinished units'
// handoffs under the next free round, while a mismatch recaptures every site
// through captureSite. Either way the review manifest holds every affected unit and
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
import { writeLogFacts } from "../../../hooks/infrastructure/log-facts";
import { repoRoot, resolveRepoPathField } from "../../_shared/libraries/repo-paths/index";
import {
  buildFreshness,
  buildRecordPath,
  BuildRecordHalt,
  parseBuildRecord,
} from "../../_shared/libraries/build-record";
import {
  DomainPurchaseHalt,
  siteUrlFor,
} from "../../dev-cf-domain-purchase/libraries/domain-purchase-core";
import {
  PHOTO_RULE_IDENTITY,
  type PhotoRuleIdentity,
  VARIETY_CARRY_FILENAME,
  VARIETY_FINDINGS_FILENAME,
  VARIETY_SPEC_FILENAME,
  type VarietyCarry,
  type VarietyDesignKey,
  type VarietyLatticePosition,
  type VarietyPair,
  buildPhotoCarry,
  designKeyFor,
  designKeysEqual,
  hashFileBytes,
  parseVarietyFindings,
  siteReviewPath,
  treeHashOrEmpty,
  varietyCarryPath,
  varietyFindingsPath,
  varietyLatticePositions,
  varietyPositionKey,
  writePhotoCarry,
  writeVarietyCarry,
} from "../../_shared/libraries/satellite-review-records";
import {
  captureSite,
  captureVarietyEvidenceComplete,
  measurementIdentity,
  readSitemap,
} from "../../_shared/libraries/satellite-site-capture";
import {
  gateNetworkText,
  gateReport,
  writeDesignRequests,
} from "../../_shared/libraries/network-text/gate";
import {
  hasSitePackage,
  sitePackageHash,
} from "../../_shared/libraries/site-design";
import { writeJsonAtomic } from "../../_shared/libraries/atomic-write";
import {
  requestIdFor,
  unfinishedUnits,
} from "../../_shared/scripts/unit-outcomes";

const UNITS_PER_BATCH = 10;
const REVIEW_DIR = "08-review";
const LEGACY_ID_PREFIX = "rendered-review";
const BATCH_LANE = ".claude/skills/_shared/scripts/batch-lane.ts";
// batch-lane requires worker log paths under a .spec/ logs-family pattern.
const LOG_DIR = ".spec/testing/logs/test-rendered-satellite-batch";

class PrepHalt extends Error {
  constructor(
    public readonly code: string,
    detail: string,
  ) {
    super(`HALT: ${code}: ${detail}`);
    this.name = "PrepHalt";
  }
}

// halt-record: the canonical halt shape every gate and capture class
// renders — `HALT: <CODE>: <detail>`. Recognizing by shape rather than
// class is what lets the exit path record halts thrown by the shared
// capture library, which is its own class.
const HALT_MESSAGE = /^HALT: ([A-Z][A-Z0-9_]+): /;

const parseHaltMessage = (message: string): { code: string } | null => {
  const match = HALT_MESSAGE.exec(message);
  return match === null ? null : { code: match[1] };
};

const objectiveText = (networkId: string, sites: string[]): string =>
  [
    `# Rendered review: ${networkId}`,
    "",
    "Follow the injected subroutine for each assigned unit and write its output through the records module.",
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
  carry_path: string;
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

// The request fingerprint hashes the capture inputs: the affected site set
// plus each site's build record bytes, dist tree, and sitemap bytes. A rerun
// where all of these match resumes the request and never recaptures.
const captureManifestPath = (siteRoot: string): string =>
  path.join(siteRoot, REVIEW_DIR, "capture", "manifest.json");

// photo-verdict-carry: the photo rule identity is a request input, so a rule
// change starts a fresh request whose carry files re-judge every photo.
export const requirementsFingerprint = async (
  networkId: string,
  siteIds: string[],
  allSites: { siteId: string; siteRoot: string }[],
  rule: PhotoRuleIdentity = PHOTO_RULE_IDENTITY,
): Promise<string> => {
  // all-kind-design-review (plan D4): every config site is a fingerprint
  // input — peer captures are request inputs on every network with two or
  // more sites — and a packaged site's live package hash binds the capture
  // set to the package it rendered (revision is covered by the hash).
  const sites = await Promise.all(
    allSites.map(async ({ siteId, siteRoot }) => {
      const recordPath = buildRecordPath(siteRoot);
      const sitemapPath = path.join(siteRoot, "03-ia", "sitemap.json");
      const manifestPath = captureManifestPath(siteRoot);
      return {
        site_id: siteId,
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
        site_package_hash: hasSitePackage(siteRoot)
          ? await sitePackageHash(siteRoot)
          : null,
      };
    }),
  );
  return sha256(
    stableJsonForHash({
      network_id: networkId,
      site_ids: siteIds,
      measurement_identity: await measurementIdentity(),
      photo_rule: { text_sha256: sha256(rule.text), version: rule.version },
      sites,
    }),
  );
};

// A peer capture stays valid while its manifest parses and still records the
// live build record and dist tree; anything else is recaptured from disk
// (plan D18). all-kind-design-review adds the package-drift leg: a packaged
// peer's manifest site_package_hash must equal the live package hash, so a
// declared-package edit with no rebuild recaptures the peer.
// peer-capture-freshness drops the measurement_hash leg — measurement drift
// never re-measures a peer whose own inputs are unchanged — and adds the
// variety-evidence leg: a manifest missing a state the variety unit reads
// (default per judged kind, the desktop header captures, the phone
// menu-open) recaptures so verify halts PEER_REVIEW_STALE naming the peer
// instead of judging on incomplete evidence.
const peerCaptureCurrent = async (
  siteRoot: string,
  kinds: readonly string[]
): Promise<boolean> => {
  const manifestPath = captureManifestPath(siteRoot);
  if (!existsSync(manifestPath)) return false;
  let manifest: unknown;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch {
    return false;
  }
  if (!isRecord(manifest)) return false;
  if (!captureVarietyEvidenceComplete(manifest.pages, kinds)) return false;
  const recordPath = buildRecordPath(siteRoot);
  const capturedInputsCurrent =
    typeof manifest.dist_tree_hash === "string" &&
    typeof manifest.build_record_hash === "string" &&
    manifest.dist_tree_hash ===
      (await treeHashOrEmpty(path.join(siteRoot, "07-build", "dist"))) &&
    existsSync(recordPath) &&
    manifest.build_record_hash === (await hashFileBytes(recordPath));
  if (!capturedInputsCurrent) return false;
  if (hasSitePackage(siteRoot)) {
    return (
      typeof manifest.site_package_hash === "string" &&
      manifest.site_package_hash === (await sitePackageHash(siteRoot))
    );
  }
  return true;
};

const VARIETY_UNIT_ID = "network-variety";

// The request-manifest unit (plan D3): outdir-relative artifact path and the
// same repo-rooted spec_path unitFor emits for sites — unit-outcomes
// fingerprints spec_path under the repo root, so the request must name the
// path the emit form carries. carry_path names the variety carry file prep
// writes beside the spec (variety-pair-carry). review_only once a findings
// file exists: the same live-flag rule unitFor applies to site units.
const varietyUnit = (
  reviewDir: string,
  manifestRel: string,
): Record<string, unknown> => ({
  unit_id: VARIETY_UNIT_ID,
  unit_type: VARIETY_UNIT_ID,
  path: `${REVIEW_DIR}/${VARIETY_FINDINGS_FILENAME}`,
  spec_path: `${manifestRel}/${REVIEW_DIR}/${VARIETY_SPEC_FILENAME}`,
  carry_path: `${manifestRel}/${REVIEW_DIR}/${VARIETY_CARRY_FILENAME}`,
  ...(existsSync(path.join(reviewDir, VARIETY_FINDINGS_FILENAME))
    ? { review_only: true }
    : {}),
});

// variety-pair-carry: compute the carry file from the prior findings and the
// current design keys. A lattice position carries only when both its sites
// are packaged now, both were packaged with keys recorded in the prior
// findings, both keys are unchanged, and the prior round's pairs hold a
// verdict at that position. Every other position — unpackaged sites involved,
// keys missing (a pre-leaf findings file) or changed, positions without a
// stored verdict — is listed to judge. The prior findings are read leniently
// the photo-carry way: an absent or unparseable file carries nothing. Keys
// are computed for every packaged site at capture time, so a mid-round
// mutation lands outside the key the verdict was judged on.
export async function buildVarietyCarry(
  networkRoot: string,
  allSites: { siteId: string; siteRoot: string }[],
  kindsBySite: ReadonlyMap<string, readonly string[]>,
): Promise<VarietyCarry> {
  const positions = varietyLatticePositions(
    allSites.map((site) => site.siteId),
    kindsBySite,
  );
  const keys: Record<string, VarietyDesignKey> = {};
  for (const { siteId, siteRoot } of allSites) {
    const key = await designKeyFor(siteRoot, siteId);
    if (key !== null) keys[siteId] = key;
  }
  let priorPairs: VarietyPair[] = [];
  let priorKeys: Record<string, VarietyDesignKey> = {};
  const priorPath = varietyFindingsPath(networkRoot);
  if (existsSync(priorPath)) {
    try {
      const prior = parseVarietyFindings(
        JSON.parse(readFileSync(priorPath, "utf8")),
      );
      priorPairs = prior.pairs;
      priorKeys = prior.design_keys ?? {};
    } catch {
      priorPairs = [];
      priorKeys = {};
    }
  }
  const verdictByPosition = new Map(
    priorPairs.map((pair) => [
      varietyPositionKey(pair.sites, pair.state, pair.state === "default" ? pair.page_kind : ""),
      pair,
    ]),
  );
  const carried: VarietyPair[] = [];
  const judge: VarietyLatticePosition[] = [];
  for (const position of positions) {
    const positionKey = varietyPositionKey(
      position.sites,
      position.state,
      position.state === "default" ? position.page_kind : "",
    );
    const verdict = verdictByPosition.get(positionKey);
    const keyParts = position.sites.map((siteId) => ({
      current: keys[siteId],
      prior: priorKeys[siteId],
    }));
    const unchanged = keyParts.every(
      (part) =>
        part.current !== undefined &&
        part.prior !== undefined &&
        designKeysEqual(part.current, part.prior),
    );
    if (verdict !== undefined && unchanged) {
      carried.push(verdict);
    } else {
      judge.push(position);
    }
  }
  return { _schema_version: "1.0.0", carried, judge, design_keys: keys };
}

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
        required: ["site_id", "capture_manifest_path", "page_kinds"],
        properties: {
          site_id: { type: "string", minLength: 1 },
          capture_manifest_path: { type: "string", minLength: 1 },
          page_kinds: {
            type: "array",
            minItems: 1,
            items: { type: "string", minLength: 1 },
          },
        },
      },
    },
  },
};

// The network-wide renderer upgrade pin (design-prep writes it; the build
// and check-site-design read the same file): 00-network/renderer-upgrade.json
// names the sites whose resolved renderer the intent overrides. Absent file
// is no pin; a malformed one refuses like every bad upgrade file.
const readRendererUpgrade = (
  networkRoot: string,
): { to_version: string; site_ids: string[] } | undefined => {
  const upgradeFilePath = path.join(
    networkRoot,
    "00-network",
    "renderer-upgrade.json",
  );
  if (!existsSync(upgradeFilePath)) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(upgradeFilePath, "utf8"));
  } catch (error) {
    throw new PrepHalt(
      "RENDERER_UPGRADE_INVALID",
      `${upgradeFilePath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const shape = parsed as { to_version?: unknown; site_ids?: unknown };
  if (
    parsed === null || typeof parsed !== "object" || Array.isArray(parsed)
    || typeof shape.to_version !== "string"
    || !Array.isArray(shape.site_ids)
    || shape.site_ids.some((entry) => typeof entry !== "string")
  ) {
    throw new PrepHalt(
      "RENDERER_UPGRADE_INVALID",
      `${upgradeFilePath}: expected {to_version: string, site_ids: string[]}`,
    );
  }
  return { to_version: shape.to_version, site_ids: shape.site_ids };
};

// Keep round numbers increasing across legacy and network-scoped handoffs.
const nextRound = (handoffDir: string, idPrefix: string): string => {
  const max: number = existsSync(handoffDir)
    ? readdirSync(handoffDir).reduce((highest, name) => {
        const match: RegExpExecArray | null = /^(.*)-r(\d+)-b\d+\.json$/.exec(name);
        if (match === null || (match[1] !== LEGACY_ID_PREFIX && match[1] !== idPrefix)) return highest;
        return Math.max(highest, Number(match[2]));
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
  try {
    return await runPrepareRenderedReview(networkId, prepLog);
  } catch (error) {
    // halt-record (criterion 1): any halt thrown after the handoff read
    // writes the prep log as FAILED carrying its halt code and message. The
    // capture library throws its own SiteCaptureHalt class, so the halt is
    // recognized by the canonical HALT: <code>: message shape, not the
    // class. A failed log write never replaces the halt — the write error
    // is swallowed and the original halt rethrows (criterion 2). Throws
    // without the halt shape write no log.
    const halt = error instanceof Error ? parseHaltMessage(error.message) : null;
    if (halt !== null && prepLog !== null) {
      try {
        await writeLogFacts(
          prepLog.logPath,
          {
            skill: prepLog.skill,
            outcome: "FAILED",
            coverage: { kind: "complete" },
            units: [],
            inventory: [],
            local_plans: [],
            halt: halt.code,
          },
          error instanceof Error ? error.message + "\n" : "\n",
          prepLog.handoffId,
        );
      } catch (writeError) {
      }
    }
    throw error;
  }
}

async function runPrepareRenderedReview(
  networkId: string,
  prepLog: PrepLogTarget | null,
): Promise<{ units: number; handoffs: string[]; siteIds: string[] }> {
  const networkRoot = networkArtifactRoot(networkId);
  const [ledger, config] = await Promise.all([
    readNetworkLedger(networkId),
    readSatelliteConfig(networkId),
  ]);
  const siteIds = affectedSites(ledger, config);

  // network-text-gates D2: the same complete comparison the build runs
  // refuses a dirty or unreadable network before capture — a network built
  // before this rule meets it here (C11).
  const gate = await gateNetworkText({
    artifactRoot: networkRoot,
    ledger,
    config,
    workedSiteIds: siteIds,
    rendererUpgrade: readRendererUpgrade(networkRoot),
  });
  if (
    gate.inputFailures.length > 0 || gate.repeatGroups.length > 0
    || gate.chromePairs.length > 0 || gate.packageViolations.length > 0
  ) {
    if (gate.inputFailures.length === 0) await writeDesignRequests(networkRoot, gate);
    throw new PrepHalt(
      gate.inputFailures.length > 0 ? "NETWORK_TEXT_INPUT" : "NETWORK_TEXT_REPEAT",
      gateReport(gate),
    );
  }

  const planned = siteIds.map((siteId) => ({
    siteId,
    siteRoot: path.join(networkRoot, siteId),
  }));

  // all-kind-design-review (plan D4): every config site, in config order.
  // Sites outside the affected set are peers — comparison inputs the prep
  // captures but never emits units for. Pair coverage exists on pooled
  // networks too, so the variety unit is unconditional at two or more sites.
  const allSites = config.sites.map((site) => ({
    siteId: site.site_id,
    siteRoot: path.join(networkRoot, site.site_id),
  }));
  const plannedIds = new Set(siteIds);
  const peers = allSites.filter((site) => !plannedIds.has(site.siteId));

  // one-build-freshness-rule: the held set (config minus ledger-archived;
  // a building site's existing record is freshness-checked like any other
  // held site) must carry a fresh build before a review is captured;
  // site_url resolves through the writer's siteUrlFor with the recorded
  // site_url as the gone-domain fallback. Runs before the fingerprint and
  // capture paths so a stale input never spends a unit or a browser run.
  const ledgerState = new Map(
    (ledger.sites ?? []).map((row) => [row.site_id, row.current_state]),
  );
  const heldForFreshness = allSites.filter((site) => {
    const state = ledgerState.get(site.siteId);
    // Archived sites can never refresh their record; a building site
    // keeps the stale record it was built with and is checked, while a
    // building site with no record at all is mid-build and skipped.
    if (state === "archived") return false;
    return (
      state !== "building" ||
      existsSync(buildRecordPath(site.siteRoot))
    );
  });
  const stale: string[] = [];
  for (const { siteId, siteRoot } of heldForFreshness) {
    try {
      const record = await parseBuildRecord(siteRoot);
      const siteUrl = siteUrlFor(ledger, config, siteId, () => record.site_url);
      const { distHash, changedInputs } = await buildFreshness(siteRoot, siteUrl);
      const distMismatch = distHash !== record.dist_tree_hash;
      if (distMismatch || changedInputs.length > 0) {
        const detail = distMismatch
          ? changedInputs.length > 0
            ? `dist,${changedInputs.join(",")}`
            : "dist"
          : changedInputs.join(",");
        stale.push(`${siteId}:${detail}`);
      }
    } catch (error) {
      if (error instanceof PrepHalt) throw error;
      if (
        error instanceof BuildRecordHalt ||
        error instanceof DomainPurchaseHalt
      ) {
        throw new PrepHalt(error.code, error.message);
      }
      throw error;
    }
  }
  if (stale.length > 0) {
    throw new PrepHalt(
      "BUILD_INPUTS_STALE",
      `${stale.join("; ")} route: re-enter network-build`,
    );
  }

  // The variety spec's judged page kinds per site: sitemap kinds in order,
  // minus not_found — the renderer's 404 page is never a judged kind.
  const kindsBySite = new Map(
    await Promise.all(
      allSites.map(
        async ({ siteId, siteRoot }): Promise<[string, string[]]> => [
          siteId,
          [
            ...new Set(
              (await readSitemap(siteRoot, siteId)).map(
                (page) => page.page_kind,
              ),
            ),
          ].filter((kind) => kind !== "not_found"),
        ],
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

  const unitFor = (siteId: string, siteRoot: string): ReviewUnit => ({
    unit_id: siteId,
    unit_type: "site",
    path: `${siteId}/08-review/site-review.json`,
    spec_path: `${manifestRel}/${siteId}/08-review/capture/manifest.json`,
    carry_path: `${manifestRel}/${siteId}/08-review/photo-carry.json`,
    ...(existsSync(siteReviewPath(siteRoot)) ? { review_only: true } : {}),
  });

  // resume ⇔ a stored request whose fingerprint still matches the inputs on
  // disk and whose request_id still fingerprints the stored manifest.
  const fingerprint = await requirementsFingerprint(
    networkId,
    siteIds,
    allSites,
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
    // variety-pair-carry: a network mid-round when the leaf landed has no
    // carry file; write it so the variety unit reads an all-judge carry and
    // writeVarietyFindings records keys for the next round.
    if (
      allSites.length >= 2 &&
      !existsSync(path.join(reviewDir, VARIETY_CARRY_FILENAME))
    ) {
      await writeVarietyCarry(
        networkRoot,
        await buildVarietyCarry(networkRoot, allSites, kindsBySite),
      );
    }
  } else {
    const stub = process.env.SATELLITE_REVIEW_CAPTURE_STUB === "1";
    const browser: IsolatedBrowser | null = stub
      ? null
      : await launchIsolatedBrowser();
    try {
      for (const { siteRoot } of planned) {
        await captureSite(siteRoot, browser);
      }
      // Peer captures (plan D1/D18): every other config site is captured
      // once; a manifest still bound to the live build record, dist tree and
      // package hash is reused, a stale or missing one is recaptured, and a
      // peer that cannot be captured propagates captureSite's own halt
      // naming it.
      if (allSites.length >= 2) {
        for (const { siteId, siteRoot } of peers) {
          if (await peerCaptureCurrent(siteRoot, kindsBySite.get(siteId) as string[])) continue;
          await captureSite(siteRoot, browser);
        }
      }
    } finally {
      if (browser !== null) await closeBrowser(browser);
    }
    // The carry file snapshots the prior review before any reviewer
    // overwrites it; a resumed request keeps the file this branch wrote.
    for (const { siteId, siteRoot } of planned) {
      await writePhotoCarry(siteRoot, buildPhotoCarry(siteRoot, siteId));
    }
    units = planned.map(({ siteId, siteRoot }) => unitFor(siteId, siteRoot));
    await mkdir(reviewDir, { recursive: true });
    if (allSites.length >= 2) {
      // The variety spec binds the unit to the capture set just written:
      // every config site in order, manifest paths relative to the network
      // root, and the sitemap page kinds the worker must pair-judge (plan
      // D4/D14).
      const specPath = path.join(reviewDir, VARIETY_SPEC_FILENAME);
      await writeJsonAtomic(
        specPath,
        {
          _schema_version: "1.0.0",
          network_id: networkId,
          sites: allSites.map(({ siteId }) => ({
            site_id: siteId,
            capture_manifest_path: `${siteId}/${REVIEW_DIR}/capture/manifest.json`,
            page_kinds: kindsBySite.get(siteId) as string[],
          })),
        },
        VARIETY_SPEC_JSON_SCHEMA,
      );
      // variety-pair-carry: written right after the spec, before any
      // reviewer runs — it reads the prior findings as they stand, exactly
      // the photo carry's posture.
      await writeVarietyCarry(
        networkRoot,
        await buildVarietyCarry(networkRoot, allSites, kindsBySite),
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
          : await requirementsFingerprint(networkId, siteIds, allSites),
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
  const idPrefix: string = `${LEGACY_ID_PREFIX}-${networkId}`;
  const round: string = nextRound(handoffDir, idPrefix);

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
  const parentPath = path.join(reviewDir, "parent.json");
  await writeFile(parentPath, JSON.stringify({
    '$schema': 'handoff-v1', id: 'parent-blueprint-1', mode: 'blueprint', skill: 'test-audit-satellite-network',
    blueprint: "satellite-network-v2", phase: "network-rendered-review",
    inputs: {}, outputs: { log_path: '/parent.md' },
  }, null, 2) + '\n');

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
      "--parent",
      repoRooted(parentPath),
      "--id-prefix",
      idPrefix,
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
      idPrefix,
      round,
      repoRooted(objectivePath),
      LOG_DIR,
      repoRooted(parentPath),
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
  handoffId: string;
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
    // halt-record (criterion 2): the stale-log cleanup never masks the run's
    // own halt — when the path cannot be removed (a directory occupying it,
    // a permission failure), the later log write fails on its own and the
    // wrapper's swallowed write failure keeps the halt's message and code.
    // Never recursive: a directory at the log path is never deleted.
    try {
      rmSync(logPath, { force: true });
    } catch (rmError) {
    }
  }
  const skill =
    isRecord(handoff) && typeof handoff.skill === "string" && handoff.skill !== ""
      ? handoff.skill
      : null;
  if (skill === null) {
    throw new PrepHalt("INVALID_PREP_HANDOFF", `${handoffPath}: missing skill`);
  }
  if (logPath === null) {
    return null;
  }
  const handoffId =
    isRecord(handoff) && typeof handoff.id === "string" && handoff.id !== ""
      ? handoff.id
      : null;
  if (handoffId === null) {
    throw new PrepHalt("INVALID_PREP_HANDOFF", `${handoffPath}: missing id`);
  }
  return {
    skill,
    logPath,
    handoffId,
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
    path.join(reviewDir, VARIETY_CARRY_FILENAME),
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
  await writeLogFacts(
    logPath,
    {
      skill,
      outcome: "DONE",
      coverage: { kind: "complete" },
      units: [],
      inventory,
      local_plans: [],
    },
    JSON.stringify({
      status: "completed",
      phase: "review-prep",
      handoff_id: handoffId,
      units: outcome.units,
      handoffs: outcome.handoffs.length,
    }) + "\n",
    handoffId,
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
