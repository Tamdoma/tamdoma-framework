#!/usr/bin/env bun
// Rendered-review gate (satellite-review plan D11-D14, all-kind-design-review
// plan D5). Reruns the network comparison over current dists, parses every
// P1-only site review, checks each review against current build/dist/capture
// hashes (package drift included), gates the kind/state variety lattice,
// synthesizes the envelope's p2_coverage from judged pairs, merges findings
// into the C3 envelope and writes <network_root>/08-review/repairs.json
// atomically, then renders the pre-gate STATUS.html through runPerNetwork and
// writes the gate handoff's outputs.log_path as a log-facts contract log. No
// envelope is written on any HALT.
//
// Usage: bun .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts <gate_handoff_path>

import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import {
  networkArtifactRoot,
  networkConfigPath,
  networkLedgerPath,
  reviewEnvelopePath,
  siteArtifactRoot,
} from "../../../workspaces/seo/satellite-network/lib/network-paths";
import {
  affectedSites,
  openCycleSite,
} from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import {
  readNetworkLedger,
  readSatelliteConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import {
  readJsonFile,
  writeJsonAtomic,
} from "../../_shared/libraries/atomic-write";
import {
  holdsDesignRepairAllowance,
} from "../../_shared/libraries/homepage-design";
import {
  hasSitePackage,
  parseSitePackage,
  SITE_PACKAGE_DIR,
  sitePackageHash,
  sitePackageHashSync,
} from "../../_shared/libraries/site-design";
import { resolveRepoPathField } from "../../_shared/libraries/repo-paths/index";
import {
  type DesignReviewRequest,
  type PairCoverage,
  parsePhotoCarry,
  parseSiteReview,
  parseVarietyFindings,
  type PhotoCarry,
  photoCarryPath,
  photoInputKey,
  type RenderedReviewEnvelope,
  type ReviewFinding,
  ReviewRecordHalt,
  type ReviewResult,
  reviewFreshness,
  PHOTO_RELEVANCE_RULE_VERSION,
  type SiteReview,
  siteReviewPath,
  type VarietyFindings,
  varietyFindingsPath,
  varietyCoverageComplete,
} from "../../_shared/libraries/satellite-review-records";
import { writeLogFacts } from "../../../hooks/infrastructure/log-facts";
import { measuredStateFailures } from "../../_shared/libraries/measured-state-failures";
import {
  HEADER_MEASURE_WIDTHS,
  pageDistFile,
  readSitemap,
  type SitemapPage,
} from "../../_shared/libraries/satellite-site-capture";
import { loadPhotosFile } from "../../dev-render-satellite/scripts/site-dist";
import { currentSnapshot } from "../../../workspaces/seo/satellite-network/lib/deployed-snapshot";
import { sha256 } from "../../../hooks/infrastructure/hash-canonical";
import type { StatusHandoff } from "../../cast-satellite-status-report/scripts/lib/state-types";
import { runPerNetwork } from "../../cast-satellite-status-report/scripts/run-per-network";
import { type AuditHandoff, runNetworkComparison } from "./audit-core";
import { hashFile } from "./audit-io";

// The dispatched skill name the completion hook's dispatch context binds; the
// log-facts contract checks facts.skill against it.
const GATE_LOG_SKILL = "test-audit-satellite-network";

class GateHalt extends Error {
  constructor(
    public readonly code: string,
    detail: string,
  ) {
    super(`HALT: ${code}: ${detail}`);
    this.name = "GateHalt";
  }
}

type GateHandoff = {
  $schema?: string;
  id: string;
  inputs: { network_id: string } & Record<string, unknown>;
  outputs?: Record<string, unknown>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const ENVELOPE_SCHEMA = {
  type: "object",
  required: [
    "blueprint",
    "output_dir",
    "units_per_batch",
    "gate_handoff_id",
    "repairs",
    "review_results",
    "p2_coverage",
  ],
  properties: {
    blueprint: { const: "satellite-network-v2" },
    output_dir: { type: "string", minLength: 1 },
    units_per_batch: { const: 10 },
    gate_handoff_id: { type: "string", minLength: 1 },
    repairs: { type: "array" },
    review_results: { type: "array" },
    p2_coverage: { type: "array" },
  },
};

interface GateInput {
  networkId: string;
  networkRoot: string;
  gateId: string;
  gateHandoff: GateHandoff;
  gateHandoffPath: string;
}

const readGateHandoff = (gateHandoffPath: string): GateHandoff => {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(gateHandoffPath, "utf8"));
  } catch (error) {
    throw new GateHalt(
      "INVALID_GATE_HANDOFF",
      `${gateHandoffPath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (
    !isRecord(value) ||
    value.$schema !== "handoff-v1" ||
    typeof value.id !== "string" ||
    value.id === "" ||
    !isRecord(value.inputs) ||
    typeof value.inputs.network_id !== "string" ||
    value.inputs.network_id === ""
  ) {
    throw new GateHalt(
      "INVALID_GATE_HANDOFF",
      `${gateHandoffPath}: missing id or inputs.network_id`,
    );
  }
  return value as GateHandoff;
};

// Criterion-2 order: comparison rerun first; a non-passing comparison blocks
// the gate before any review is read.
const rerunComparison = async (input: GateInput): Promise<void> => {
  const config = await readSatelliteConfig(input.networkId);
  const ledger = await readNetworkLedger(input.networkId);
  // favicon-audit: same held-set rule as render-sites — archived sites are
  // excluded; a held site with no payload halts FAVICON_PAYLOAD_MISSING.
  const archived = new Set(
    ledger.sites
      .filter((row) => row.current_state === "archived")
      .map((row) => row.site_id),
  );
  const payloadPaths = config.sites
    .filter((site) => !archived.has(site.site_id))
    .map((site) =>
      path.join(
        siteArtifactRoot(input.networkId, site.site_id),
        "08-audit",
        "per-site-comparison-payload.json",
      ),
    );
  const networkDir = path.join(input.networkRoot, "09-network");
  const handoff: AuditHandoff = {
    $schema: "handoff-v1",
    inputs: {
      mode: "network-comparison",
      network_id: input.networkId,
      network_root: input.networkRoot,
      network_config_path: networkConfigPath(input.networkId),
      ledger_path: networkLedgerPath(input.networkId),
      payload_paths: payloadPaths,
    },
    outputs: {
      network_dir: networkDir,
      log_path: path.join(
        input.networkRoot,
        "08-review",
        "logs",
        "network-comparison.log.json",
      ),
    },
  };
  const comparison = (await runNetworkComparison(handoff)) as {
    overall_status: string;
    halt_code?: string;
  };
  if (comparison.overall_status !== "pass" && comparison.overall_status !== "skipped") {
    throw new GateHalt(
      comparison.halt_code ?? "NETWORK_COMPARISON_FAILED",
      `network-comparison ${comparison.overall_status}`,
    );
  }
};

// Site-nav D9: an affected site's review must hold at least one menu-open P1
// entry; peers are comparison inputs and never face this check. A menu-open
// fail entry still satisfies the requirement; its evidence is enforced by the
// review parser's fail-evidence rule.
export function requireMenuOpenEvidence(siteId: string, review: SiteReview): void {
  if (!review.p1.some((entry) => entry.state === "menu-open")) {
    throw new GateHalt(
      "REVIEW_MENU_EVIDENCE_MISSING",
      `site=${siteId}: no menu-open P1 entry`,
    );
  }
}

// The capture states the cross-check judges: every menu-open, every
// header and every nav-groups capture on an affected site must either
// measure clean or be failed by the review on the exact
// (url_path, width, state). Peers are
// exempt: their captures are comparison inputs verified by hash (same shape
// as requireMenuOpenEvidence's peer exemption), and their recapture route is
// their own cycle. One direction only: a model fail where measured passes
// never halts.
const requireMeasuredJudged = (
  siteRoot: string,
  siteId: string,
  review: SiteReview,
): void => {
  const captureDir = path.join(siteRoot, "08-review", "capture");
  const manifestPath = path.join(captureDir, "manifest.json");
  if (!existsSync(manifestPath)) {
    throw new GateHalt(
      "REVIEW_CAPTURE_RECAPTURE",
      `site=${siteId}: missing ${manifestPath}`,
    );
  }
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
    pages?: Array<{
      url_path?: string;
      captures?: Array<{ state?: string; width?: number; measured_json?: string }>;
    }>;
  };
  for (const width of HEADER_MEASURE_WIDTHS.filter((w) => w < 1024)) {
    const captured: boolean = (manifest.pages ?? []).some(
      (page) => page.url_path === "/" && (page.captures ?? []).some(
        (capture) => capture.state === "header" && capture.width === width,
      ),
    );
    if (!captured) {
      throw new GateHalt(
        "REVIEW_CAPTURE_RECAPTURE",
        `site=${siteId}: missing capture /|${width}|header in ${manifestPath}`,
      );
    }
  }
  for (const page of manifest.pages ?? []) {
    for (const capture of page.captures ?? []) {
      const isMenu = capture.state === "menu-open";
      const isHeader = capture.state === "header";
      const isNavGroups = capture.state === "nav-groups";
      if (!isMenu && !isHeader && !isNavGroups) continue;
      const tuple = `${String(page.url_path)}|${String(capture.width)}|${String(capture.state)}`;
      const p1 = review.p1.find(
        (entry) =>
          entry.url_path === page.url_path &&
          entry.width === capture.width &&
          entry.state === capture.state,
      );
      if (p1 === undefined) {
        throw new GateHalt(
          "REVIEW_CAPTURE_RECAPTURE",
          `site=${siteId}: no P1 entry for ${tuple}`,
        );
      }
      const measuredPath = path.join(captureDir, String(capture.measured_json));
      if (typeof capture.measured_json !== "string" || !existsSync(measuredPath)) {
        throw new GateHalt(
          "REVIEW_CAPTURE_RECAPTURE",
          `site=${siteId}: missing measured ${String(capture.measured_json)}`,
        );
      }
      const measuredJson = JSON.parse(readFileSync(measuredPath, "utf8")) as Record<string, unknown>;
      const stateField = isMenu ? "menu_open" : isHeader ? "header_fit" : "nav_groups";
      const value = measuredJson[stateField];
      if (!isRecord(value)) {
        throw new GateHalt(
          "REVIEW_CAPTURE_RECAPTURE",
          `site=${siteId}: missing field ${stateField} in ${String(capture.measured_json)}`,
        );
      }
      const failures = measuredStateFailures(capture.state as "menu-open" | "header" | "nav-groups", value, p1.width);
      const missingField = failures.find((failure) => failure.startsWith("missing field"));
      if (missingField !== undefined) {
        throw new GateHalt(
          "REVIEW_CAPTURE_RECAPTURE",
          `site=${siteId}: ${String(capture.measured_json)} ${missingField}`,
        );
      }
      if (failures.length > 0 && p1.result !== "fail") {
        throw new GateHalt(
          "REVIEW_MEASURED_UNJUDGED",
          `site=${siteId} tuple=${tuple}: ${failures[0]}`,
        );
      }
    }
  }
};

// Collect every attribute and url() reference a built page carries: src and
// href attribute values, srcset candidates with their width descriptors
// trimmed, and css url() references. Exact set membership only — a substring
// scan would accept a href the page never references.
const pageAssetRefs = (html: string): Set<string> => {
  const refs = new Set<string>();
  for (const match of html.matchAll(
    /\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,
  )) {
    refs.add(match[1] ?? match[2] ?? match[3] ?? "");
  }
  for (const match of html.matchAll(/\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const list = match[1] ?? match[2] ?? "";
    for (const candidate of list.split(",")) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url !== undefined && url !== "") refs.add(url);
    }
  }
  for (const match of html.matchAll(
    /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s"']+))\s*\)/g,
  )) {
    refs.add(match[1] ?? match[2] ?? match[3] ?? "");
  }
  refs.delete("");
  return refs;
};

// photo-relevance-review (plan D4): verdict binding on fresh affected
// reviews only. The review's photos[] verdicts must cover exactly the
// current photos.json entries; each verdict's url_path is the entry's
// sitemap url_path and its asset_href is an exact reference in that entry's
// built page whose dist bytes sha256-equal the entry's source file.
// photo-verdict-carry: each verdict's input_key equals the key recomputed
// from the current inputs, each carried verdict equals the carry file prep
// wrote, and a fail verdict names its failure. Peers never reach
// this call; a site with no entries accepts absent or [] verdicts and
// refuses any verdict. Reasons name the verdict's entry_index (or the
// missing entry's index for coverage gaps).
export async function requirePhotoVerdicts(
  siteRoot: string,
  siteId: string,
  review: SiteReview,
): Promise<void> {
  // A function declaration, not a const arrow: only declared never-returning
  // functions close the guard branches for the control-flow analysis.
  function invalid(entryIndex: number, reason: string): never {
    throw new GateHalt(
      "PHOTO_VERDICTS_INVALID",
      `site=${siteId} entry=${entryIndex}: ${reason}`,
    );
  }
  const { entries } = loadPhotosFile(siteRoot, siteId);
  const verdicts = review.photos ?? [];
  if (entries.length === 0) {
    if (verdicts.length > 0) {
      invalid(verdicts[0].entry_index, "verdicts refused: photos.json holds no entries");
    }
    return;
  }
  const rerun = "re-run review-prep and the rendered review for the network";
  let carry: PhotoCarry;
  try {
    carry = parsePhotoCarry(siteRoot);
  } catch (error) {
    if (!(error instanceof ReviewRecordHalt)) throw error;
    throw new GateHalt(
      "PHOTO_VERDICTS_INVALID",
      `site=${siteId} path=${photoCarryPath(siteRoot)}: ${error.message}; ${rerun}`,
    );
  }
  for (const index of [...carry.carried.map((verdict) => verdict.entry_index), ...carry.judge]) {
    if (index >= entries.length) invalid(index, "carry entry names no photos.json entry");
  }
  const covered = new Set(verdicts.map((verdict) => verdict.entry_index));
  for (let index = 0; index < entries.length; index += 1) {
    if (!covered.has(index)) invalid(index, "entry has no verdict");
  }
  for (const verdict of verdicts) {
    if (verdict.entry_index < 0 || verdict.entry_index >= entries.length) {
      invalid(verdict.entry_index, "verdict names no photos.json entry");
    }
  }
  const seen = new Set<number>();
  for (const verdict of verdicts) {
    if (seen.has(verdict.entry_index)) {
      invalid(verdict.entry_index, "duplicate verdict for entry");
    }
    seen.add(verdict.entry_index);
  }
  const pages = await readSitemap(siteRoot, siteId);
  const urlPathBySlug = new Map<string, string>();
  for (const page of pages) {
    if (page.slug !== undefined) urlPathBySlug.set(page.slug, page.url_path);
  }
  const urlPathByEntry = new Map<number, string>();
  for (const verdict of verdicts) {
    const entry = entries[verdict.entry_index]!;
    const urlPath = urlPathBySlug.get(entry.page);
    if (urlPath === undefined) {
      invalid(verdict.entry_index, `entry page ${entry.page} has no sitemap row`);
    }
    urlPathByEntry.set(verdict.entry_index, urlPath);
    if (verdict.url_path !== urlPath) {
      invalid(
        verdict.entry_index,
        `url_path ${verdict.url_path} differs from the entry's sitemap url_path ${urlPath}`,
      );
    }
  }
  const distDir = path.join(siteRoot, "07-build", "dist");
  const refsByEntry = new Map<number, Set<string>>();
  for (const verdict of verdicts) {
    const urlPath = urlPathByEntry.get(verdict.entry_index)!;
    const pageFile = path.join(distDir, pageDistFile(urlPath));
    if (!existsSync(pageFile)) {
      invalid(
        verdict.entry_index,
        `built page ${pageDistFile(urlPath)} for ${urlPath} is absent from dist`,
      );
    }
    refsByEntry.set(
      verdict.entry_index,
      pageAssetRefs(readFileSync(pageFile, "utf8")),
    );
  }
  for (const verdict of verdicts) {
    if (!refsByEntry.get(verdict.entry_index)!.has(verdict.asset_href)) {
      invalid(
        verdict.entry_index,
        `asset_href ${verdict.asset_href} is not referenced by the entry's built page ${urlPathByEntry.get(verdict.entry_index)!}`,
      );
    }
    const distAsset = path.join(distDir, verdict.asset_href.slice(1));
    const relative = path.relative(distDir, distAsset);
    if (
      relative.startsWith("..") ||
      path.isAbsolute(relative) ||
      !existsSync(distAsset)
    ) {
      invalid(
        verdict.entry_index,
        `asset_href ${verdict.asset_href} resolves outside dist or is absent`,
      );
    }
    const entry = entries[verdict.entry_index]!;
    const source = path.join(siteRoot, "06-images", "pages", entry.page, entry.file);
    if (
      !existsSync(source) ||
      sha256(readFileSync(distAsset)) !== sha256(readFileSync(source))
    ) {
      invalid(
        verdict.entry_index,
        `dist asset ${verdict.asset_href} bytes differ from source 06-images/pages/${entry.page}/${entry.file}`,
      );
    }
  }
  for (const verdict of verdicts) {
    if (verdict.rule_version !== PHOTO_RELEVANCE_RULE_VERSION) {
      invalid(
        verdict.entry_index,
        `rule_version ${verdict.rule_version} differs from PHOTO_RELEVANCE_RULE_VERSION ${PHOTO_RELEVANCE_RULE_VERSION}`,
      );
    }
  }
  for (const verdict of verdicts) {
    if (verdict.result !== "fail") continue;
    if (review.result === "pass") {
      invalid(verdict.entry_index, "fail verdict in a passing review");
    }
    if (verdict.failure === undefined) {
      invalid(verdict.entry_index, "fail verdict without failure");
    }
  }
  for (const verdict of verdicts) {
    if (verdict.input_key === undefined) {
      invalid(verdict.entry_index, `verdict has no input_key (written before photo verdict carry); ${rerun}`);
    }
    let key: string;
    try {
      key = photoInputKey(siteRoot, siteId, verdict.entry_index);
    } catch (error) {
      if (!(error instanceof ReviewRecordHalt)) throw error;
      invalid(verdict.entry_index, `key input refused: ${error.message}`);
    }
    if (verdict.input_key !== key) {
      invalid(verdict.entry_index, `input_key differs from the recomputed key (an input changed after the review); ${rerun}`);
    }
  }
  const finalByEntry = new Map(verdicts.map((verdict) => [verdict.entry_index, verdict] as const));
  for (const carried of carry.carried) {
    const final = finalByEntry.get(carried.entry_index)!;
    for (const field of ["result", "shows", "input_key", "failure"] as const) {
      if (final[field] !== carried[field]) {
        invalid(carried.entry_index, `carried verdict differs from the carry file on ${field}`);
      }
    }
  }
}

// One line per failing photo of every failed review, in siteIds order:
// relevance fail verdicts, then broken-photo findings joined to the verdict
// on the same entry for their asset_href.
const photoRepairLines = (
  siteIds: string[],
  reviews: ReadonlyMap<string, { review: SiteReview }>,
): string[] =>
  siteIds.flatMap((siteId) => {
    const review = reviews.get(siteId)?.review;
    if (review === undefined || review.result !== "fail") return [];
    const photos = review.photos ?? [];
    const relevance = photos
      .filter((verdict) => verdict.result === "fail")
      .map((verdict) =>
        `site=${siteId} photos=${siteId}/06-images/photos.json entry=${verdict.entry_index} asset_href=${verdict.asset_href} relevance: ${verdict.failure ?? "no failure recorded"}`,
      );
    const broken = review.findings
      .filter((finding): finding is Extract<ReviewFinding, { kind: "photo" }> => finding.kind === "photo")
      .map((finding) => {
        const href = photos.find((verdict) => verdict.entry_index === finding.entry_index)?.asset_href ?? "none";
        return `site=${siteId} photos=${finding.photos_path} entry=${finding.entry_index} asset_href=${href} broken: ${finding.failure}`;
      });
    return [...relevance, ...broken];
  });

// Merge (D13, all-kind-design-review D5, halt-record): repair-required
// classes collect instead of throwing — a page_content finding collects
// PAGE_CONTENT_REPAIR_REQUIRED, and a fail photo verdict or photo finding
// collects PHOTO_REPAIR_REQUIRED naming the failing photos of its own site;
// the caller raises one halt after the design merge. A failed review whose
// findings hold nothing repair-required and nothing mergeable still halts
// REVIEW_FINDINGS_MISSING at once: there is nothing to collect and nothing
// to write, so it stays fail-fast. chrome findings accumulate into one
// undispatched chrome.json repair entry (producer operator — check.review
// A-F2, no review worker may write the design lane's file); design findings
// never produce a dispatch entry — they feed mergeVarietyFindings'
// design-request merge, which runs at any site count, instead.
export function mergeReviewFindings(
  networkId: string,
  siteIds: string[],
  reviews: ReadonlyMap<string, { review: SiteReview }>,
): {
  repairs: RenderedReviewEnvelope["repairs"];
  halts: Array<{ code: string; detail: string }>;
} {
  const repairs: RenderedReviewEnvelope["repairs"] = [];
  const halts: Array<{ code: string; detail: string }> = [];
  for (const siteId of siteIds) {
    const entry = reviews.get(siteId);
    if (entry === undefined) continue;
    if (entry.review.result !== "fail") continue;
    const pageContent = entry.review.findings.find(
      (finding) => finding.kind === "page_content",
    );
    if (pageContent !== undefined) {
      halts.push({
        code: "PAGE_CONTENT_REPAIR_REQUIRED",
        detail: `site=${siteId} url_path=${pageContent.url_path}: ${pageContent.failure}`,
      });
    }
    const photoRepair =
      (entry.review.photos ?? []).some((verdict) => verdict.result === "fail") ||
      entry.review.findings.some((finding) => finding.kind === "photo");
    if (photoRepair) {
      halts.push({
        code: "PHOTO_REPAIR_REQUIRED",
        detail: `${photoRepairLines([siteId], reviews).join("\n")}\nre-place through the photo-gate --reply done --placements, then rebuild and rendered review`,
      });
    }
    const chrome = entry.review.findings.filter(
      (finding): finding is Extract<ReviewFinding, { kind: "chrome" }> =>
        finding.kind === "chrome",
    );
    const design = entry.review.findings.filter(
      (finding) => finding.kind === "design",
    );
    if (
      pageContent === undefined &&
      !photoRepair &&
      chrome.length === 0 &&
      design.length === 0
    ) {
      throw new GateHalt(
        "REVIEW_FINDINGS_MISSING",
        `site=${siteId}: failed review carries no findings`,
      );
    }
    if (chrome.length > 0) {
      // Distinct unit id: a failed site can carry both a chrome entry and a
      // design request, and batch-lane rejects one unit_id in two batches.
      // (check.review A-F2) chrome entries are undispatched operator
      // dispositions: the review batch repairs only entries whose units it
      // may edit, and 04-content/chrome.json is written by the design lane.
      repairs.push({
        unit_id: siteId + "/chrome",
        path: `${siteId}/04-content/chrome.json`,
        kind: "chrome",
        items: chrome,
        producer: "operator",
        judgment: "chrome-repair",
        spec_path: `seo/satellite-network/${networkId}/${siteId}/08-review/site-review.json`,
      });
    }
  }
  return { repairs, halts };
}

// ---------------------------------------------------------------------------
// all-kind-design-review (plan D5): same_design pairs route to one
// design-review request per picked site; a repeated verdict blocks the
// repaired members in 00-network/homepage-design-blocked.json
// instead. designFindings carries each failed review's kind:'design' failures
// into the same route: a designed site under the allowance gets a request,
// every other site a blocked row. Merge rows dedup on site so a re-block
// keeps one row per site.
// ---------------------------------------------------------------------------

// homepage-photo-subjects-vary (plan D6): a site's home photos are approved
// when every current home entry's page, file and image bytes equal the same
// entry and bytes in the site's current deployed snapshot tree. A site with
// no deployed snapshot has none. alt, placement and page copy never count.
export async function hasApprovedHomePhotos(
  networkId: string,
  siteId: string,
  homeSlug: string,
): Promise<boolean> {
  const snapshot = await currentSnapshot(networkId, siteId);
  if (snapshot === null) return false;
  const siteRoot = siteArtifactRoot(networkId, siteId);
  const deployed = loadPhotosFile(snapshot.tree_root, siteId).entries.filter(
    (entry) => entry.page === homeSlug,
  );
  const bytesOf = (root: string, file: string): string =>
    sha256(readFileSync(path.join(root, "06-images", "pages", homeSlug, file)));
  return loadPhotosFile(siteRoot, siteId)
    .entries.filter((entry) => entry.page === homeSlug)
    .every(
      (entry) =>
        deployed.some((shipped) => shipped.file === entry.file) &&
        bytesOf(siteRoot, entry.file) === bytesOf(snapshot.tree_root, entry.file),
    );
}

export interface BlockedVarietyRow {
  site: string;
  revision: number;
  reasons: string[];
  at: string;
}

const DESIGN_REVIEW_REQUEST_SCHEMA = {
  type: "object",
  required: ["reasons", "pairs", "source"],
  properties: {
    reasons: { type: "array" },
    pairs: { type: "array" },
    source: { const: "network-variety" },
  },
};

export const BLOCKED_VARIETY_ROWS_SCHEMA = {
  type: "array",
  items: {
    type: "object",
    required: ["site", "revision", "reasons", "at"],
    properties: {
      site: { type: "string", minLength: 1 },
      revision: { type: "number" },
      reasons: { type: "array" },
      at: { type: "string", minLength: 1 },
    },
  },
};

// A site holds the design allowance only while it carries a package and is
// under the repair cap — a pooled site is absent from `sites` and can never
// hold a request, so its same-look verdicts block instead of repairing. A
// same_design pair with no repaired member goes to the first member holding
// the allowance; a later pair naming a site that already holds a request folds
// into it. Design findings write reasons only, never profile or slot names.
// null findings means no judged pairs ran (the network is under the
// comparison's site minimum); created rows stamp spec_path on creation —
// 08-review/variety-findings.json for pair-created rows, the site review for
// finding-created rows — and appended reasons never change it.
// halt-record: `haltingSites` carries the members of every convergence
// group halting this round; a same_design pair touching one of them writes
// nothing — no request, no blocked row, no allowance — because the judgment
// the pair rests on is deferred past the photo halt. `inScope` is the
// walk's affected-site scope (the verify caller passes it always): a
// same_design pair with no member in scope writes no request and no fold —
// design-prep serves only the walk's sites, so such a request could never
// be converted this walk — and its members are recorded as blocked rows
// for operator disposition instead; the count-holder fallback never picks
// an out-of-scope member either. Null keeps the unscoped legacy behavior.
export function mergeVarietyFindings(
  findings: VarietyFindings | null,
  sites: ReadonlyMap<string, { repairs_used?: number; revision?: number; repair_cycle_id?: string | null; open_cycle_id?: string | null }>,
  designFindings: ReadonlyMap<string, string[]>,
  haltingSites: ReadonlySet<string> = new Set<string>(),
  inScope: ReadonlySet<string> | null = null,
): {
  requests: ReadonlyMap<string, { reasons: string[]; pairs: [string, string][]; spec_path: string }>;
  blocked: Array<{ site: string; revision: number; reasons: string[]; spec_path: string }>;
} {
  const requests = new Map<
    string,
    { reasons: string[]; pairs: [string, string][]; spec_path: string }
  >();
  const blocked = new Map<
    string,
    { site: string; revision: number; reasons: string[]; spec_path: string }
  >();
  const holdsAllowance = (siteId: string): boolean =>
    sites.has(siteId) &&
    holdsDesignRepairAllowance(
      sites.get(siteId)?.repairs_used ?? 0,
      sites.get(siteId)?.repair_cycle_id ?? null,
      sites.get(siteId)?.open_cycle_id ?? null,
    );
  const isOpenHolder = (siteId: string): boolean =>
    holdsAllowance(siteId) &&
    (sites.get(siteId)?.open_cycle_id ?? null) !== null;
  const blockSite = (siteId: string, reasons: string[], specPath: string): void => {
    const row = blocked.get(siteId);
    if (row === undefined) {
      blocked.set(siteId, {
        site: siteId,
        revision: sites.get(siteId)?.revision ?? 0,
        reasons: [...reasons],
        spec_path: specPath,
      });
    } else {
      row.reasons.push(...reasons);
    }
  };
  for (const [siteId, reasons] of designFindings) {
    if (requests.has(siteId)) {
      requests.get(siteId)!.reasons.push(...reasons);
    } else if (holdsAllowance(siteId)) {
      requests.set(siteId, {
        reasons: [...reasons],
        pairs: [],
        spec_path: `${siteId}/08-review/site-review.json`,
      });
    } else {
      blockSite(siteId, reasons, `${siteId}/08-review/site-review.json`);
    }
  }
  if (findings !== null) {
    for (const pair of findings.pairs) {
      if (!pair.same_design) continue;
      if (pair.sites.some((siteId) => haltingSites.has(siteId))) continue;
      const reasons = Object.entries(pair.reasons).map(
        ([aspect, text]) => `${aspect}: ${text}`,
      );
      // re-check F1 round 3: an outside-only pair is unserviceable — every
      // member lies outside the walk — so it folds nowhere and creates no
      // request; its members are recorded as blocked rows for operator
      // disposition, the same rows the fall-through below writes.
      if (inScope !== null && !pair.sites.some((siteId) => inScope.has(siteId))) {
        for (const siteId of pair.sites) {
          blockSite(siteId, reasons, "08-review/variety-findings.json");
        }
        continue;
      }
      // repair-allowance-per-walk: an in-map non-holder blocks the pair
      // unless another member holds through the walk rule — a walk-holder
      // takes the request without moving the spent member's repair. Count
      // holders never rescue a spent member: the pair writes rows for its
      // non-holding members and dies. A peer outside the walk blocks rows
      // only when no member holds through the walk rule.
      const walkHolds = (siteId: string): boolean =>
        sites.has(siteId) &&
        holdsAllowance(siteId) &&
        !holdsDesignRepairAllowance(
          sites.get(siteId)?.repairs_used ?? 0,
          sites.get(siteId)?.repair_cycle_id ?? null,
          null,
        );
      const nonHolders = pair.sites.filter((siteId) => sites.has(siteId) && !holdsAllowance(siteId));
      if (nonHolders.length > 0 && !pair.sites.some(walkHolds)) {
        for (const siteId of nonHolders) {
          blockSite(siteId, reasons, "08-review/variety-findings.json");
        }
        continue;
      }
      // re-check F1 round 2: folding follows the same recipient rule as the
      // pick. A fold into an open member's existing request comes first; a
      // fold into a closed member's request never happens while some member
      // is an open holder — design-prep serves only the walk, so the open
      // member's repair would be lost — and the pair falls through to the
      // pick, which prefers the open holder.
      const openHolderWithRequest = pair.sites.find(
        (siteId) => requests.has(siteId) && isOpenHolder(siteId),
      );
      const closedHolderWithRequest = pair.sites.find(
        (siteId) => requests.has(siteId) && !isOpenHolder(siteId),
      );
      const foldTarget =
        openHolderWithRequest ??
        (pair.sites.some(isOpenHolder) ? undefined : closedHolderWithRequest);
      if (foldTarget !== undefined) {
        const request = requests.get(foldTarget)!;
        request.pairs.push([pair.sites[0], pair.sites[1]]);
        request.reasons.push(...reasons);
        continue;
      }
      // re-check F1 round 3: the count-holder fallback never lands on an
      // out-of-scope member. Scoping active, in-scope is the open cycle for
      // ledger sites, so the first preference already covers open holders
      // and the fallback serves only the full-network (or unscoped) case.
      const picked =
        pair.sites.find(isOpenHolder) ??
        pair.sites.find(
          (siteId) =>
            holdsAllowance(siteId) &&
            (inScope === null || inScope.has(siteId)),
        );
      if (picked !== undefined) {
        requests.set(picked, {
          reasons: [...reasons],
          pairs: [[pair.sites[0], pair.sites[1]]],
          spec_path: "08-review/variety-findings.json",
        });
        continue;
      }
      for (const siteId of pair.sites) {
        blockSite(siteId, reasons, "08-review/variety-findings.json");
      }
    }
  }
  return { requests, blocked: [...blocked.values()] };
}

// Shared with design-prep. Keep the latest blocked revision per site and
// merge reasons only within that revision.
export function mergeBlockedVarietyRows(
  existing: BlockedVarietyRow[],
  additions: BlockedVarietyRow[],
): BlockedVarietyRow[] {
  const merged = new Map<string, BlockedVarietyRow>();
  for (const addition of [...existing, ...additions]) {
    const row = merged.get(addition.site);
    if (row === undefined || row.revision < addition.revision) {
      merged.set(addition.site, { ...addition, reasons: [...addition.reasons] });
      continue;
    }
    if (row.revision !== addition.revision) continue;
    for (const reason of addition.reasons) {
      if (!row.reasons.includes(reason)) row.reasons.push(reason);
    }
  }
  return [...merged.values()];
}

// halt-record: the canonical halt shape every gate and capture class
// renders — `HALT: <CODE>: <detail>`.
const HALT_MESSAGE = /^HALT: ([A-Z][A-Z0-9_]+): /;

const parseHaltMessage = (message: string): { code: string } | null => {
  const match = HALT_MESSAGE.exec(message);
  return match === null ? null : { code: match[1] };
};

// halt-record (criterion 1): one exit path. The handoff parses before any
// logging can resolve a log path, so INVALID_GATE_HANDOFF still writes
// nothing; every other exit writes the gate log through writeLogFacts —
// DONE on success, FAILED carrying the halt code and message on a halt.
// The shared readers throw plain Errors, so the halt is recognized by the
// canonical HALT: <code>: message shape, not the class. A failed log write
// never replaces the halt: the write error is swallowed and the original
// halt rethrows (criterion 2). Throws without the halt shape write no log.
export async function verifyRenderedReview(
  gateHandoffPath: string,
): Promise<RenderedReviewEnvelope> {
  const gateHandoff = readGateHandoff(gateHandoffPath);
  const logField = isRecord(gateHandoff.outputs)
    ? gateHandoff.outputs.log_path
    : undefined;
  try {
    return await runVerifyRenderedReview(gateHandoffPath);
  } catch (error) {
    const halt = error instanceof Error ? parseHaltMessage(error.message) : null;
    if (halt !== null && typeof logField === "string" && logField !== "") {
      try {
        await writeLogFacts(
          logField,
          {
            skill: GATE_LOG_SKILL,
            outcome: "FAILED",
            coverage: { kind: "complete" },
            units: [],
            inventory: [],
            local_plans: [],
            halt: halt.code,
          },
          error instanceof Error ? error.message + "\n" : "\n",
          gateHandoff.id,
        );
      } catch {
        // The halt's own code and message never yield to a log-write failure.
      }
    }
    throw error;
  }
}

async function runVerifyRenderedReview(
  gateHandoffPath: string,
): Promise<RenderedReviewEnvelope> {
  const gateHandoff = readGateHandoff(gateHandoffPath);
  const networkId = gateHandoff.inputs.network_id;
  const networkRoot = networkArtifactRoot(networkId);
  const gateId = gateHandoff.id;
  const input: GateInput = {
    networkId,
    networkRoot,
    gateId,
    gateHandoff,
    gateHandoffPath,
  };

  // One canonical envelope path: a stale envelope from an earlier run never
  // survives this run (the write below replaces it after every check passes).
  rmSync(reviewEnvelopePath(networkRoot), { force: true });

  await rerunComparison(input);

  const [ledger, config] = await Promise.all([
    readNetworkLedger(networkId),
    readSatelliteConfig(networkId),
  ]);
  const affected = new Set(affectedSites(ledger, config));
  const siteIds = config.sites.map((site) => site.site_id);

  // Parse every site review and check freshness (D11 step 2). Affected sites
  // get SITE_REVIEW_* names; peers halt PEER_REVIEW_STALE (D12).
  const reviews = new Map<string, { siteRoot: string; review: SiteReview }>();
  for (const siteId of siteIds) {
    const siteRoot = siteArtifactRoot(networkId, siteId);
    if (!existsSync(siteReviewPath(siteRoot))) {
      if (affected.has(siteId)) {
        throw new GateHalt(
          "SITE_REVIEW_MISSING",
          `site=${siteId}: no site-review.json`,
        );
      }
      throw new GateHalt(
        "PEER_REVIEW_STALE",
        `site=${siteId}: no site-review.json`,
      );
    }
    let review: SiteReview;
    try {
      review = await parseSiteReview(siteRoot);
    } catch (error) {
      if (error instanceof ReviewRecordHalt) {
        throw new GateHalt(
          "SITE_REVIEW_INVALID",
          `site=${siteId} ${error.field}: ${error.message}`,
        );
      }
      throw error;
    }
    const result: ReviewResult = {
      site_id: siteId,
      result: review.result,
      evidence_path: `${siteId}/08-review/site-review.json`,
      build_record_hash: review.build_record_hash,
      dist_tree_hash: review.dist_tree_hash,
      capture_manifest_hash: review.capture_manifest_hash,
    };
    const freshness = await reviewFreshness(siteRoot, result);
    if (!affected.has(siteId)) {
      if (freshness !== "fresh") {
        throw new GateHalt(
          "PEER_REVIEW_STALE",
          `site=${siteId}: peer review ${freshness}`,
        );
      }
      if (review.result === "fail") {
        throw new GateHalt(
          "PEER_REVIEW_STALE",
          `site=${siteId}: peer review failed`,
        );
      }
    } else if (freshness === "missing" || freshness === "stale") {
      throw new GateHalt(
        freshness === "missing" ? "SITE_REVIEW_MISSING" : "SITE_REVIEW_STALE",
        `site=${siteId}: review ${freshness}`,
      );
    } else {
      // fresh: the affected review needs menu-open evidence (D9), every
      // measured phone-header/menu-close failure judged on its exact tuple
      // (phone-chrome-fit D10), and photo verdicts bound to the current
      // photos.json entries (photo-relevance-review D4). Peers are exempt
      // from all three.
      requireMenuOpenEvidence(siteId, review);
      requireMeasuredJudged(siteRoot, siteId, review);
      await requirePhotoVerdicts(siteRoot, siteId, review);
    }
    reviews.set(siteId, { siteRoot, review });
  }

  // The page-kind lattice the variety unit judged against: each site's
  // sitemap kinds (not_found excluded inside varietyCoverageComplete) plus
  // the current capture-manifest bytes staleness binds findings to.
  const sitemapKinds = new Map<string, Set<string>>();
  const sitemapPages = new Map<string, SitemapPage[]>();
  for (const siteId of siteIds) {
    const pages = await readSitemap(
      siteArtifactRoot(networkId, siteId),
      siteId,
    );
    sitemapPages.set(siteId, pages);
    sitemapKinds.set(siteId, new Set(pages.map((page) => page.page_kind)));
  }
  const captureManifestPathFor = (siteId: string): string =>
    path.join(
      siteArtifactRoot(networkId, siteId),
      "08-review",
      "capture",
      "manifest.json",
    );
  const currentCaptureHash = new Map<string, string>();
  for (const siteId of siteIds) {
    currentCaptureHash.set(siteId, hashFile(captureManifestPathFor(siteId)));
  }

  // kind:'design' findings route into the design-request merge — each
  // request reason is url_path plus the failure text; they never produce
  // dispatch entries.
  const designFindings = new Map<string, string[]>();
  for (const siteId of siteIds) {
    const entry = reviews.get(siteId)!;
    if (entry.review.result !== "fail") continue;
    const reasons = entry.review.findings
      .filter(
        (finding): finding is Extract<ReviewFinding, { kind: "design" }> =>
          finding.kind === "design",
      )
      .map((finding) => `${finding.url_path}: ${finding.failure}`);
    if (reasons.length > 0) designFindings.set(siteId, reasons);
  }

  const collectedHalts: Array<{ code: string; detail: string }> = [];
  const haltingGroupSites = new Set<string>();
  const merge = mergeReviewFindings(networkId, siteIds, reviews);
  collectedHalts.push(...merge.halts);
  const repairs = merge.repairs;

  // all-kind-design-review (plan D5): the design-request merge and the
  // request/blocked writes run at any site count; the variety findings file
  // is consumed only at two or more sites and p2_coverage is synthesized
  // from its judged pairs. Order inside the block is fixed (N3): coverage,
  // staleness, merge, then the request/blocked writes — every halt below
  // leaves no envelope. Every request or blocked row also lands one
  // operator-produced 'design' repair entry so the outcome holds the gate
  // without dispatching a rendered-review worker.
  const designRepairs: RenderedReviewEnvelope["repairs"] = [];
  const designedSiteIds = siteIds.filter((siteId) =>
    hasSitePackage(siteArtifactRoot(networkId, siteId)),
  );
  const sameDesignNamed = new Set<string>(designFindings.keys());
  const p2Coverage: PairCoverage[] = [];
  let findings: VarietyFindings | null = null;
  if (siteIds.length >= 2) {
    const findingsPath = varietyFindingsPath(networkRoot);
    if (!existsSync(findingsPath)) {
      throw new GateHalt(
        "VARIETY_FINDINGS_MISSING",
        `${findingsPath}: required when the network holds two or more sites`,
      );
    }
    try {
      findings = parseVarietyFindings(
        JSON.parse(readFileSync(findingsPath, "utf8")),
      );
    } catch (error) {
      throw new GateHalt(
        "VARIETY_FINDINGS_INVALID",
        `${findingsPath}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    for (const siteId of siteIds) {
      if (!findings.sites.includes(siteId)) {
        throw new GateHalt(
          "VARIETY_COVERAGE_MISSING",
          `site=${siteId}: not listed in ${findingsPath}`,
        );
      }
    }
    if (!varietyCoverageComplete(findings, siteIds, sitemapKinds)) {
      throw new GateHalt(
        "VARIETY_COVERAGE_MISSING",
        `${findingsPath}: expected every shared kind at state default plus both chrome states per unordered site pair`,
      );
    }
    for (const siteId of findings.sites) {
      if (findings.capture_manifest_hashes[siteId] !== currentCaptureHash.get(siteId)) {
        throw new GateHalt(
          "VARIETY_FINDINGS_STALE",
          `site=${siteId}: capture hash in ${findingsPath} differs from the current capture manifest`,
        );
      }
      // Package drift: a designed site's capture bound to an older package
      // hash invalidates every pair naming it, matching reviewFreshness's
      // own drift leg.
      const siteRoot = siteArtifactRoot(networkId, siteId);
      if (hasSitePackage(siteRoot)) {
        const manifest = JSON.parse(
          readFileSync(captureManifestPathFor(siteId), "utf8"),
        ) as { site_package_hash?: unknown };
        if (
          typeof manifest.site_package_hash !== "string" ||
          manifest.site_package_hash !== sitePackageHashSync(siteRoot)
        ) {
          throw new GateHalt(
            "VARIETY_FINDINGS_STALE",
            `site=${siteId}: capture manifest site_package_hash differs from the live package`,
          );
        }
      }
    }
    for (const pair of findings.pairs) {
      if (pair.same_design) {
        for (const siteId of pair.sites) sameDesignNamed.add(siteId);
      }
    }
    // homepage-photo-subjects-vary (plan D7), halt-record: a converged
    // group holding a site without approved home photos collects one halt
    // entry per group instead of throwing here; the halt rises after the
    // design merge writes, and every member of a halting group suppresses
    // same_design writes this round.
    const groupLines: string[] = [];
    const haltLines: string[] = [];
    for (const group of findings.homepage_photos.groups) {
      const unapproved: string[] = [];
      for (const siteId of group.sites) {
        const homeSlug = sitemapPages
          .get(siteId)!
          .find((page) => page.page_kind === "home")?.slug;
        if (homeSlug === undefined) {
          throw new GateHalt(
            "SITEMAP_INVALID",
            `site=${siteId} path=${path.join(siteArtifactRoot(networkId, siteId), "03-ia", "sitemap.json")}: no home row with a slug`,
          );
        }
        if (!(await hasApprovedHomePhotos(networkId, siteId, homeSlug))) unapproved.push(siteId);
      }
      const context = group.sites.filter((siteId) => !unapproved.includes(siteId));
      if (unapproved.length > 0) {
        haltLines.push(
          `subject=${JSON.stringify(group.subject)} change=${unapproved.join(",")} context=${context.length > 0 ? context.join(",") : "none"}`,
        );
        for (const siteId of group.sites) haltingGroupSites.add(siteId);
      } else {
        groupLines.push(
          `home photos converge on ${JSON.stringify(group.subject)}: sites=${group.sites.join(",")} all have approved (deployed) home photos, no halt`,
        );
      }
    }
    if (haltLines.length > 0) {
      collectedHalts.push({
        code: "PHOTO_REPAIR_REQUIRED",
        detail: `home photos converge\n${haltLines.join("\n")}\ngive the change sites new home photos first (photo-gate generation plan or a new drop), new placements second (photo-gate --reply done --placements), then rebuild and rendered review`,
      });
    }
    for (const line of groupLines) process.stdout.write(`${line}\n`);
  }
  const mergeSites = new Map<string, { repairs_used: number; revision: number; repair_cycle_id: string | null; open_cycle_id: string | null }>();
  for (const siteId of designedSiteIds) {
    const manifest = parseSitePackage(
      readFileSync(
        path.join(
          siteArtifactRoot(networkId, siteId),
          SITE_PACKAGE_DIR,
          "manifest.json",
        ),
        "utf8",
      ),
    );
    mergeSites.set(siteId, {
      repairs_used: manifest.repairs_used,
      revision: manifest.revision,
      repair_cycle_id: manifest.repair_cycle_id,
      open_cycle_id: ledger !== null ? openCycleSite(ledger, siteId)?.cycle_id ?? null : null,
    });
  }
  const merged = mergeVarietyFindings(findings, mergeSites, designFindings, haltingGroupSites, affected);
  for (const [siteId, request] of merged.requests) {
    const body: DesignReviewRequest = {
      reasons: request.reasons,
      pairs: request.pairs,
      source: "network-variety",
    };
    await writeJsonAtomic(
      path.join(
        siteArtifactRoot(networkId, siteId),
        "05-design-system",
        "design-review-request.json",
      ),
      body,
      DESIGN_REVIEW_REQUEST_SCHEMA,
    );
    designRepairs.push({
      unit_id: siteId,
      path: `${siteId}/05-design-system/design-review-request.json`,
      kind: "design",
      items: [{ reasons: request.reasons, pairs: request.pairs }],
      producer: "operator",
      judgment: "design-repair",
      spec_path: request.spec_path,
    });
  }
  for (const row of merged.blocked) {
    designRepairs.push({
      unit_id: row.site,
      path: "00-network/homepage-design-blocked.json",
      kind: "design",
      items: [{ reasons: row.reasons }],
      producer: "operator",
      judgment: "design-blocked",
      spec_path: row.spec_path,
    });
  }
  if (merged.blocked.length > 0) {
    const blockedPath = path.join(
      networkRoot,
      "00-network",
      "homepage-design-blocked.json",
    );
    const at = new Date().toISOString();
    const existing = existsSync(blockedPath)
      ? await readJsonFile<BlockedVarietyRow[]>(blockedPath)
      : [];
    await writeJsonAtomic(
      blockedPath,
      mergeBlockedVarietyRows(
        existing,
        // spec_path stays out of the file: the blocked rows keep their
        // {site, revision, reasons, at} shape.
        merged.blocked.map((row) => ({
          site: row.site,
          revision: row.revision,
          reasons: row.reasons,
          at,
        })),
      ),
      BLOCKED_VARIETY_ROWS_SCHEMA,
    );
  }

  // halt-record (criteria 3-4): one halt after the design merge writes
  // names every collected repair class with its route and the requests and
  // blocked rows just written. A single class keeps its own code; several
  // classes collapse to REPAIR_REQUIRED. The envelope stays unwritten on
  // every halt, collected or fail-fast.
  if (collectedHalts.length > 0) {
    const writtenLines: string[] = [];
    if (merged.requests.size > 0) {
      writtenLines.push(
        `design-review-request.json written for ${[...merged.requests.keys()].join(",")}`,
      );
    }
    if (merged.blocked.length > 0) {
      writtenLines.push(
        `blocked rows for ${merged.blocked.map((row) => row.site).join(",")}`,
      );
    }
    throw new GateHalt(
      collectedHalts.length === 1 ? collectedHalts[0].code : "REPAIR_REQUIRED",
      `${collectedHalts.map((halt) => `${halt.code}: ${halt.detail}`).join("\n")}${writtenLines.length > 0 ? `\n${writtenLines.join("\n")}` : ""}`,
    );
  }

  if (siteIds.length >= 2) {
    // p2_coverage synthesized from the judged lattice (resolve-gate's D15
    // reader needs one main and one chrome row per shared kind per pair):
    // region main comes from the kind's state-default pair row, region
    // chrome from the pair's judged desktop-chrome row.
    for (let left = 0; left < siteIds.length; left += 1) {
      for (let right = left + 1; right < siteIds.length; right += 1) {
        const pairSites: [string, string] = [siteIds[left], siteIds[right]];
        const rows = findings!.pairs.filter(
          (pair) =>
            pair.sites.includes(pairSites[0]) &&
            pair.sites.includes(pairSites[1]),
        );
        const chromeCoveredBy = rows.find(
          (pair) => pair.state === "desktop-chrome",
        )?.sites[0];
        for (const row of rows) {
          if (row.state !== "default") continue;
          p2Coverage.push({
            sites: pairSites,
            page_kind: row.page_kind,
            region: "main",
            covered_by: row.sites[0],
          });
          if (chromeCoveredBy !== undefined) {
            p2Coverage.push({
              sites: pairSites,
              page_kind: row.page_kind,
              region: "chrome",
              covered_by: chromeCoveredBy,
            });
          }
        }
      }
    }
  }

  const reviewResults: ReviewResult[] = siteIds.map((siteId) => {
    const review = reviews.get(siteId)!.review;
    return {
      site_id: siteId,
      result: review.result,
      evidence_path: `${siteId}/08-review/site-review.json`,
      build_record_hash: review.build_record_hash,
      dist_tree_hash: review.dist_tree_hash,
      capture_manifest_hash: review.capture_manifest_hash,
    };
  });

  const envelope: RenderedReviewEnvelope = {
    blueprint: "satellite-network-v2",
    output_dir: `/seo/satellite-network/${networkId}`,
    units_per_batch: 10,
    gate_handoff_id: gateId,
    repairs: [...repairs, ...designRepairs],
    review_results: reviewResults,
    p2_coverage: p2Coverage,
  };
  await writeJsonAtomic(
    reviewEnvelopePath(networkRoot),
    envelope,
    ENVELOPE_SCHEMA,
  );

  // Acceptance (plan D5): a passing verify accepts each designed site no
  // same_design pair or design finding named — the envelope is written, so
  // acceptance can cite it as the review record. Named sites keep
  // acceptance: null.
  for (const siteId of designedSiteIds) {
    const review: SiteReview = reviews.get(siteId)!.review;
    if (sameDesignNamed.has(siteId) || review.result !== "pass") continue;
    const siteRoot = siteArtifactRoot(networkId, siteId);
    const designDir = path.join(siteRoot, SITE_PACKAGE_DIR);
    // Acceptance hashes the declared package inputs; the manifest exists by
    // the designedSiteIds predicate but the existsSync keeps the write honest
    // if the package vanished mid-run.
    if (!existsSync(path.join(designDir, "manifest.json"))) {
      continue;
    }
    const manifestPath = path.join(designDir, "manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<
      string,
      unknown
    >;
    await writeJsonAtomic(
      manifestPath,
      {
        ...manifest,
        acceptance: {
          design_hash: await sitePackageHash(siteRoot),
          build_record_hash: review.build_record_hash,
          review_record: path.relative(
            networkRoot,
            reviewEnvelopePath(networkRoot),
          ),
        },
      },
      { type: "object" },
    );
  }

  // Pre-gate STATUS through the status skill's own runner (D11); the report
  // ships its own stylesheet and reads no operator DS input.
  const statusHandoff: StatusHandoff = {
    $schema: "handoff-v1",
    inputs: {
      mode: "per-network",
      network_id: networkId,
      network_root: networkRoot,
      network_config_path: networkConfigPath(networkId),
      ledger_path: networkLedgerPath(networkId),
    },
    outputs: {
      log_path: path.join(
        networkRoot,
        "08-review",
        "logs",
        "status-report.log.json",
      ),
    },
  };
  runPerNetwork(statusHandoff);

  const gateLog = isRecord(gateHandoff.outputs)
    ? gateHandoff.outputs.log_path
    : undefined;
  if (typeof gateLog === "string" && gateLog !== "") {
    // Log-facts contract log through the one writer: frontmatter facts first,
    // the JSON stamp line as the body. The body's "status":"completed"
    // matches neither consumer HALT/failed regex, and no status: key appears
    // in the frontmatter.
    await writeLogFacts(
      gateLog,
      {
        skill: GATE_LOG_SKILL,
        outcome: "DONE",
        coverage: { kind: "complete" },
        units: [],
        inventory: [],
        local_plans: [],
      },
      JSON.stringify({
        status: "completed",
        gate: "network-review-verify",
        gate_handoff_id: gateId,
        repairs: envelope.repairs.length,
      }) + "\n",
      gateHandoff.id,
    );
  }

  return envelope;
}

const main = async (): Promise<void> => {
  const [gateHandoffPath] = process.argv.slice(2);
  if (!gateHandoffPath) {
    process.stderr.write(
      "usage: verify-rendered-review.ts <gate_handoff_path>\n",
    );
    process.exit(2);
  }
  const envelope = await verifyRenderedReview(gateHandoffPath);
  process.stdout.write(
    `repairs=${envelope.repairs.length} review_results=${envelope.review_results.length} p2_coverage=${envelope.p2_coverage.length}\n`,
  );
};

if (import.meta.main) {
  main().catch((error) => {
    process.stderr.write(
      (error instanceof Error ? error.message : String(error)) + "\n",
    );
    process.exit(1);
  });
}
