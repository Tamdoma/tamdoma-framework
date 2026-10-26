#!/usr/bin/env bun
// Rendered-review gate (satellite-review plan D11-D14). Reruns the network
// comparison over current dists, parses every site review, checks each review
// against current build/dist/capture hashes, checks P2 pair coverage, merges
// findings into the C3 envelope and writes <network_root>/08-review/repairs.json
// atomically, then renders the pre-gate STATUS.html through runPerNetwork and
// writes the gate handoff's outputs.log_path as a log-facts contract log. No
// envelope is written on any HALT.
//
// Usage: bun .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts <network_id> <gate_handoff_path>

import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  networkArtifactRoot,
  networkConfigPath,
  networkLedgerPath,
  siteArtifactRoot,
} from "../../../workspaces/seo/satellite-network/lib/network-paths";
import {
  affectedSites,
  type UpdateCycle,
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
  DESIGN_REPAIR_ALLOWANCE,
  homepageDesignFamilies,
} from "../../_shared/libraries/homepage-design";
import {
  hasSitePackage,
  packageDesignFamilies,
  parseSitePackage,
  SITE_PACKAGE_DIR,
  sitePackageHash,
} from "../../_shared/libraries/site-design";
import { loadProfilePool, profileById } from "../../dev-render-satellite/scripts/profiles";
import { resolveRendererVersion } from "../../dev-render-satellite/scripts/render-sites";
import {
  loadVariantModuleTable,
  type VariantModuleTable,
  type VariantSlot,
} from "../../dev-render-satellite/scripts/variant-assignment";
import { fontStack } from "../../dev-render-satellite/templates/styles";
import { resolveRepoPathField } from "../../_shared/libraries/repo-paths/index";
import {
  type DesignReviewRequest,
  type FindingProfile,
  type PairCoverage,
  parseSiteReview,
  parseVarietyFindings,
  type RenderedReviewEnvelope,
  type ReviewFinding,
  ReviewRecordHalt,
  type ReviewResult,
  reviewFreshness,
  type SiteReview,
  siteReviewPath,
  type VarietyFindings,
  varietyFindingsPath,
  varietyCoverageComplete,
} from "../../_shared/libraries/satellite-review-records";
import { readSitemap } from "../../_shared/libraries/satellite-site-capture";
import type { StatusHandoff } from "../../cast-satellite-status-report/scripts/lib/state-types";
import { runPerNetwork } from "../../cast-satellite-status-report/scripts/run-per-network";
import { type AuditHandoff, runNetworkComparison } from "./audit-core";
import { hashFile } from "./audit-io";
import { gateRunDir } from "../../_shared/scripts/gate-repairs";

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
  id?: unknown;
  inputs?: Record<string, unknown>;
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

const REVIEW_REGIONS = ["chrome", "main"] as const;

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
    value.id === ""
  ) {
    throw new GateHalt(
      "INVALID_GATE_HANDOFF",
      `${gateHandoffPath}: missing id`,
    );
  }
  return value;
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
  if (comparison.overall_status !== "pass") {
    throw new GateHalt(
      comparison.halt_code ?? "NETWORK_COMPARISON_FAILED",
      `network-comparison ${comparison.overall_status}`,
    );
  }
};

// Hash currency for coverage (D12): the review's capture binding equals the
// current capture manifest bytes. A failed review still covers when current.
const captureCurrent = (siteRoot: string, review: SiteReview): boolean =>
  hashFile(path.join(siteRoot, "08-review", "capture", "manifest.json")) ===
  review.capture_manifest_hash;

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

// phone-chrome-fit D9/D10: the rubric's measured state rules as code — the
// cross-check and the reviewer run one rule. Returns failure strings; a
// "missing field: <name>" entry names a required measured field absent from
// the capture (a recapture condition, not a judged defect). header_fit is
// width-polymorphic: rows/overflow_px is the desktop shape, the brand/toggle
// fields are the phone shape.
export function measuredStateFailures(
  state: "menu-open" | "header",
  measured: Record<string, unknown>,
): string[] {
  const failures: string[] = [];
  const missing = (field: string): void => {
    failures.push(`missing field: ${field}`);
  };
  const flag = (value: unknown, field: string): void => {
    if (value === undefined) missing(field);
    else if (value !== true) failures.push(`${field} is ${JSON.stringify(value)}`);
  };
  const zero = (value: unknown, field: string): void => {
    if (value === undefined) missing(field);
    else if (value !== 0) failures.push(`${field} is ${JSON.stringify(value)}`);
  };
  if (state === "menu-open") {
    flag(measured.open, "open");
    if (measured.controls === undefined) missing("controls");
    else if (typeof measured.controls !== "number" || measured.controls < 1) {
      failures.push(`controls is ${JSON.stringify(measured.controls)}`);
    }
    flag(measured.last_link_visible, "last_link_visible");
    const closes = isRecord(measured.closes) ? measured.closes : undefined;
    const tap = isRecord(closes?.tap) ? (closes as { tap: Record<string, unknown> }).tap : undefined;
    flag(tap?.closed, "closes.tap.closed");
    flag(tap?.focus_on_toggle, "closes.tap.focus_on_toggle");
    const jsOff = isRecord(measured.js_off) ? measured.js_off : undefined;
    flag(jsOff?.opens, "js_off.opens");
    flag(jsOff?.closes, "js_off.closes");
    return failures;
  }
  if ("rows" in measured) {
    if (typeof measured.rows !== "number" || measured.rows > 1) {
      failures.push(`rows is ${JSON.stringify(measured.rows)}`);
    }
    zero(measured.overflow_px, "overflow_px");
    return failures;
  }
  if (measured.brand_clipped === undefined) missing("brand_clipped");
  else if (measured.brand_clipped === true) failures.push("brand_clipped is true");
  if (measured.brand_text === undefined) missing("brand_text");
  if (measured.clip_ancestors === undefined) missing("clip_ancestors");
  zero(measured.overflow_x_px, "overflow_x_px");
  flag(measured.toggle_visible, "toggle_visible");
  return failures;
}

// review-profile-teeth D2: the measured design_profile block on a
// default-state capture must match the expectation the site's
// variant-assignment implies. A missing block is a recapture condition, each
// differing field a rendered defect; comparisons ignore wrapping quotes, and
// font fields compare only the primary family, case-insensitively.
interface ExpectedProfile {
  heading_family: string;
  body_family: string;
  spacing?: string;
  radius?: string;
}

export function measuredProfileFailures(
  measured: Record<string, unknown>,
  expected: ExpectedProfile,
): string[] {
  const block = measured.design_profile;
  if (!isRecord(block)) return ["design_profile missing"];
  const unquote = (value: unknown): string =>
    String(value).replace(/["']/g, "");
  const primaryFamily = (value: unknown): string =>
    unquote(value).split(",")[0].trim().toLowerCase();
  const comparable = {
    heading_family: primaryFamily,
    body_family: primaryFamily,
    spacing: unquote,
    radius: unquote,
  } as const;
  // Fields absent from the expectation are never compared: a package site's
  // profile names only the two font families (renderer-package-cutover D10).
  return (Object.keys(expected) as Array<keyof typeof comparable>)
    .filter(
      (field) =>
        comparable[field](block[field]) !== comparable[field](expected[field]),
    )
    .map((field) => `design_profile field ${field} differs`);
}

// design-render-path D14: a designed homepage takes its profile
// expectation from the saved design's font roles (a role the design declares
// no font for keeps the profile stack; the site stylesheet still emits
// --profile-* spacing and radius). Every other page and every site without a
// design keeps the variant-assignment profile expectation.
export function expectedDesignProfile(
  siteRoot: string,
  urlPath: string,
  profile: {
    fonts: { heading: { family: string }; body: { family: string } };
    spacingRem: { md: number | string };
    radiusRem: number | string;
  },
): ExpectedProfile {
  const expected = {
    heading_family: fontStack(profile.fonts.heading.family),
    body_family: fontStack(profile.fonts.body.family),
    spacing: profile.spacingRem.md + "rem",
    radius: profile.radiusRem + "rem",
  };
  // review-B F1: the expectation is the stack the design stylesheet emits
  // into --design-font-<role> (manifest fallback), not fontStack's profile
  // fallback; homepage-design.ts owns the rule so capture stubs emit the
  // same expectation.
  return {
    ...expected,
    ...homepageDesignFamilies(siteRoot, urlPath, expected),
  };
}

// D2 wiring: for a site whose variant-assignment binds a profile (absent
// record, absent renderer_version, null/non-string profile, or an empty
// version pool all skip — a no-profile renderer carries no expectation),
// every default-state capture's measured_json must carry a matching
// design_profile block, for affected and peer sites alike.
const requireProfileMeasured = (siteRoot: string, siteId: string): void => {
  const captureDir = path.join(siteRoot, "08-review", "capture");
  const manifestPath = path.join(captureDir, "manifest.json");
  // renderer-package-cutover: a package site's expectation is the manifest's
  // role families — no variant assignment, no profile pool, no spacing or
  // radius fields to compare.
  const packageFamilies = packageDesignFamilies(siteRoot);
  let expectedFor: (urlPath: string) => ExpectedProfile;
  if (packageFamilies !== null) {
    expectedFor = () => packageFamilies;
  } else {
    const assignmentPath = path.join(siteRoot, "07-build", "variant-assignment.json");
    if (!existsSync(assignmentPath)) return;
    let record: unknown;
    try {
      record = JSON.parse(readFileSync(assignmentPath, "utf8"));
    } catch {
      return;
    }
    if (!isRecord(record)) return;
    const { renderer_version: version, profile: profileId } = record;
    if (typeof version !== "string" || typeof profileId !== "string") return;
    if (loadProfilePool(version).length === 0) return;
    const profile = profileById(version, profileId);
    expectedFor = (urlPath: string) =>
      expectedDesignProfile(siteRoot, urlPath, profile);
  }
  if (!existsSync(manifestPath)) return;
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
    pages?: Array<{
      url_path?: string;
      captures?: Array<{ state?: string; measured_json?: string }>;
    }>;
  };
  for (const page of manifest.pages ?? []) {
    const expected = expectedFor(String(page.url_path));
    for (const capture of page.captures ?? []) {
      if (capture.state !== "default") continue;
      const measuredPath = path.join(captureDir, String(capture.measured_json));
      if (
        typeof capture.measured_json !== "string" ||
        !existsSync(measuredPath)
      ) {
        throw new GateHalt(
          "REVIEW_CAPTURE_RECAPTURE",
          `site=${siteId}: missing measured ${String(capture.measured_json)}`,
        );
      }
      const measured = JSON.parse(
        readFileSync(measuredPath, "utf8"),
      ) as Record<string, unknown>;
      const failures = measuredProfileFailures(measured, expected);
      if (failures.length === 0) continue;
      if (failures.some((failure) => failure.includes("missing"))) {
        throw new GateHalt(
          "REVIEW_CAPTURE_RECAPTURE",
          `site=${siteId}: ${String(capture.measured_json)}: design_profile missing`,
        );
      }
      const field =
        (Object.keys(expected) as Array<keyof typeof expected>).find(
          (name) => failures.some((failure) => failure.includes(name)),
        ) ?? "design_profile";
      throw new GateHalt(
        "RENDERED_PROFILE_DEFECT",
        `site=${siteId} url_path=${String(page.url_path)} field=${field}`,
      );
    }
  }
};

// The capture states the cross-check judges: every menu-open and every
// phone header capture on an affected site must either measure clean or be
// failed by the review on the exact (url_path, width, state). Peers are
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
  for (const width of [360, 390]) {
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
      const isPhoneHeader =
        capture.state === "header" &&
        typeof capture.width === "number" &&
        capture.width < 1024;
      if (!isMenu && !isPhoneHeader) continue;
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
      const value = isMenu ? measuredJson.menu_open : measuredJson.header_fit;
      if (!isRecord(value)) {
        throw new GateHalt(
          "REVIEW_CAPTURE_RECAPTURE",
          `site=${siteId}: missing field ${isMenu ? "menu_open" : "header_fit"} in ${String(capture.measured_json)}`,
        );
      }
      const measured: Record<string, unknown> = isMenu ? value : {
        brand_clipped: value.brand_clipped,
        brand_text: value.brand_text,
        clip_ancestors: value.clip_ancestors,
        overflow_x_px: value.overflow_x_px,
        toggle_visible: value.toggle_visible,
      };
      const failures = measuredStateFailures(capture.state as "menu-open" | "header", measured);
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

// review-profile-teeth D4: one judged profile repair per update cycle.
// judged-repairs.json records each emitted round; a corrupt or absent record
// reads as zero rounds.
interface JudgedRepairRound {
  cycle_key: string | null;
  gate_handoff_id: string;
  peer: string;
  page_kind: string;
  region: string;
  recorded_at: string;
}

const JUDGED_REPAIRS_SCHEMA = {
  type: "object",
  required: ["schema", "rounds"],
  properties: {
    schema: { const: "1.0.0" },
    rounds: { type: "array" },
  },
};

const judgedRepairsPath = (siteRoot: string): string =>
  path.join(siteRoot, "08-review", "judged-repairs.json");

const readJudgedRepairRounds = (siteRoot: string): JudgedRepairRound[] => {
  const filePath = judgedRepairsPath(siteRoot);
  if (!existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(readFileSync(filePath, "utf8")) as {
      rounds?: JudgedRepairRound[];
    };
    return parsed?.rounds ?? [];
  } catch {
    return [];
  }
};

// A failed review's first profile-carrying assignment finding is the judged
// repair this verify emits for the site.
const profileFinding = (review: SiteReview): FindingProfile | undefined => {
  if (review.result !== "fail") return undefined;
  return review.findings.find(
    (finding): finding is Extract<ReviewFinding, { kind: "assignment" }> =>
      finding.kind === "assignment" && finding.profile !== undefined,
  )?.profile;
};

// Merge (D13): all assignment findings for a site give one repair entry with
// every finding in items; all chrome findings give one chrome.json entry; a
// module defect halts, a page_content or photo finding blocks with no file,
// conflicting slot proposals halt ASSIGNMENT_CONFLICT. Photo findings never
// produce repair entries.
export function mergeReviewFindings(
  networkId: string,
  siteIds: string[],
  reviews: ReadonlyMap<string, { review: SiteReview }>,
  pinned: ReadonlyMap<string, { version: string; table: VariantModuleTable }>,
): RenderedReviewEnvelope["repairs"] {
  const repairs: RenderedReviewEnvelope["repairs"] = [];
  for (const siteId of siteIds) {
    const entry = reviews.get(siteId);
    if (entry === undefined) continue;
    if (entry.review.result !== "fail") continue;
    const defect = entry.review.findings.find(
      (finding): finding is Extract<ReviewFinding, { kind: "module_defect" }> =>
        finding.kind === "module_defect",
    );
    if (defect !== undefined) {
      throw new GateHalt(
        "RENDERED_MODULE_DEFECT",
        `site=${siteId} slot=${defect.slot} module=${defect.module} url_path=${defect.url_path}: ${defect.failure}`,
      );
    }
    const pageContent = entry.review.findings.find(
      (finding) => finding.kind === "page_content",
    );
    if (pageContent !== undefined) {
      throw new GateHalt(
        "PAGE_CONTENT_REPAIR_REQUIRED",
        `site=${siteId} url_path=${pageContent.url_path}: ${pageContent.failure}`,
      );
    }
    const photo = entry.review.findings.find(
      (finding) => finding.kind === "photo",
    );
    if (photo !== undefined) {
      throw new GateHalt(
        "PHOTO_REPAIR_REQUIRED",
        `site=${siteId} photos=${photo.photos_path} entry=${photo.entry_index}: ${photo.failure}`,
      );
    }
    const assignments = entry.review.findings.filter(
      (finding): finding is Extract<ReviewFinding, { kind: "assignment" }> =>
        finding.kind === "assignment",
    );
    const chrome = entry.review.findings.filter(
      (finding): finding is Extract<ReviewFinding, { kind: "chrome" }> =>
        finding.kind === "chrome",
    );
    if (assignments.length === 0 && chrome.length === 0) {
      throw new GateHalt(
        "REVIEW_FINDINGS_MISSING",
        `site=${siteId}: failed review carries no findings`,
      );
    }
    // D2 gate half: a proposed slot module outside the site's pinned
    // renderer table is not a repair; it routes to renderer_upgrade.
    if (assignments.length > 0) {
      const pin = pinned.get(siteId)!;
      for (const finding of assignments) {
        for (const [slot, module] of Object.entries(finding.slots)) {
          if (!pin.table[slot as VariantSlot].includes(module)) {
            throw new GateHalt(
              "REVIEW_MODULE_NOT_PINNED",
              `site=${siteId} slot=${slot} module=${module}: not in renderer ${pin.version} modules.json; module unavailable under the site's pinned renderer requires renderer_upgrade`,
            );
          }
        }
      }
    }
    const bySlot = new Map<string, Set<string>>();
    for (const finding of assignments) {
      for (const [slot, module] of Object.entries(finding.slots)) {
        const seen = bySlot.get(slot) ?? new Set<string>();
        seen.add(module);
        bySlot.set(slot, seen);
      }
    }
    for (const [slot, modules] of bySlot) {
      if (modules.size > 1) {
        throw new GateHalt(
          "ASSIGNMENT_CONFLICT",
          `site=${siteId} slot=${slot} modules=${[...modules].join(",")}`,
        );
      }
    }
    if (assignments.length > 0) {
      repairs.push({
        unit_id: siteId,
        path: `${siteId}/08-review/site-review.json`,
        kind: "assignment",
        items: assignments,
        spec_path: `seo/satellite-network/${networkId}/${siteId}/08-review/capture/manifest.json`,
      });
    }
    if (chrome.length > 0) {
      // Distinct unit id: a mixed assignment+chrome envelope must stay
      // dispatchable, and batch-lane rejects one unit_id in two batches.
      repairs.push({
        unit_id: siteId + "/chrome",
        path: `${siteId}/04-content/chrome.json`,
        kind: "chrome",
        items: chrome,
        spec_path: `seo/satellite-network/${networkId}/${siteId}/08-review/site-review.json`,
      });
    }
  }
  return repairs;
}

// ---------------------------------------------------------------------------
// network-variety-review (plan D8/D10): same_design pairs route to one
// design-review request per picked site; a pair whose members both spent the
// repair allowance blocks them in 00-network/homepage-design-blocked.json
// instead. Merge rows dedup on site so a re-block keeps one row per site.
// ---------------------------------------------------------------------------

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
    source: { const: "homepage-variety" },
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

// A site named in a same_design pair appears in at most one request (first
// pick wins); a later pair naming that site folds into the existing request.
export function mergeVarietyFindings(
  findings: VarietyFindings,
  sites: ReadonlyMap<string, { repairs_used?: number; revision?: number }>,
): {
  requests: ReadonlyMap<string, { reasons: string[]; pairs: [string, string][] }>;
  blocked: Array<{ site: string; revision: number; reasons: string[] }>;
} {
  const requests = new Map<
    string,
    { reasons: string[]; pairs: [string, string][] }
  >();
  const blocked = new Map<
    string,
    { site: string; revision: number; reasons: string[] }
  >();
  const siteOrder = new Map(findings.sites.map((siteId, index) => [siteId, index]));
  // A site that already used its allowance (the pending request spends the
  // slot) cannot take another repair; a site absent from the map holds the
  // full allowance.
  const holdsAllowance = (siteId: string): boolean =>
    (sites.get(siteId)?.repairs_used ?? 0) < DESIGN_REPAIR_ALLOWANCE;
  for (const pair of findings.pairs) {
    if (!pair.same_design) continue;
    const reasons = Object.entries(pair.reasons).map(
      ([aspect, text]) => `${aspect}: ${text}`,
    );
    const holder = pair.sites.find((siteId) => requests.has(siteId));
    if (holder !== undefined) {
      const request = requests.get(holder)!;
      request.pairs.push([pair.sites[0], pair.sites[1]]);
      request.reasons.push(...reasons);
      continue;
    }
    const picked = [...pair.sites]
      .sort(
        (a, b) =>
          (siteOrder.get(a) ?? findings.sites.length) -
          (siteOrder.get(b) ?? findings.sites.length),
      )
      .find(holdsAllowance);
    if (picked !== undefined) {
      requests.set(picked, {
        reasons: [...reasons],
        pairs: [[pair.sites[0], pair.sites[1]]],
      });
      continue;
    }
    for (const siteId of pair.sites) {
      const row = blocked.get(siteId);
      if (row === undefined) {
        blocked.set(siteId, {
          site: siteId,
          revision: sites.get(siteId)?.revision ?? 0,
          reasons: [...reasons],
        });
      } else {
        row.reasons.push(...reasons);
      }
    }
  }
  return { requests, blocked: [...blocked.values()] };
}

// design-prep shares this merge (plan D10): rows key on site, an existing row
// keeps its `at` and gains the new reasons, dedup'd; no row is ever replaced.
export function mergeBlockedVarietyRows(
  existing: BlockedVarietyRow[],
  additions: BlockedVarietyRow[],
): BlockedVarietyRow[] {
  const merged = new Map<string, BlockedVarietyRow>();
  for (const row of existing) {
    merged.set(row.site, { ...row, reasons: [...row.reasons] });
  }
  for (const addition of additions) {
    const row = merged.get(addition.site);
    if (row === undefined) {
      merged.set(addition.site, { ...addition, reasons: [...addition.reasons] });
      continue;
    }
    for (const reason of addition.reasons) {
      if (!row.reasons.includes(reason)) row.reasons.push(reason);
    }
  }
  return [...merged.values()];
}

export async function verifyRenderedReview(
  networkId: string,
  gateHandoffPath: string,
): Promise<RenderedReviewEnvelope> {
  const networkRoot = networkArtifactRoot(networkId);
  const gateHandoff = readGateHandoff(gateHandoffPath);
  const gateId = gateHandoff.id as string;
  const input: GateInput = {
    networkId,
    networkRoot,
    gateId,
    gateHandoff,
    gateHandoffPath,
  };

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
  const pinned = new Map<string, { version: string; table: VariantModuleTable }>();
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
      // fresh: the affected review needs menu-open evidence (D9) and every
      // measured phone-header/menu-close failure judged on its exact tuple
      // (phone-chrome-fit D10). Peers are exempt from both.
      requireMenuOpenEvidence(siteId, review);
      requireMeasuredJudged(siteRoot, siteId, review);
    }
    // review-profile-teeth D2: every profiled site's default-state captures
    // must carry the expected design_profile, affected and peers alike.
    requireProfileMeasured(siteRoot, siteId);
    reviews.set(siteId, { siteRoot, review });
    if (review.result === "fail") {
      const version = await resolveRendererVersion({ siteRoot, siteId });
      // Package sites ship no module table: an empty table keeps the pinned
      // map total so an assignment finding halts REVIEW_MODULE_NOT_PINNED.
      const table = hasSitePackage(siteRoot)
        ? { header_nav: [], hero: [], hierarchy: [], columns: [], footer: [] }
        : loadVariantModuleTable(version);
      pinned.set(siteId, { version, table });
    }
  }

  // review-profile-teeth D4: a site that already emitted a judged profile
  // repair this update cycle gets no second round.
  const cycleList = (ledger.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const cycleKey =
    cycleList.length === 0 ? null : cycleList[cycleList.length - 1].cycle_id;
  const profileRepairs: Array<{
    siteId: string;
    siteRoot: string;
    profile: FindingProfile;
  }> = [];
  for (const siteId of siteIds) {
    const entry = reviews.get(siteId)!;
    const profile = profileFinding(entry.review);
    if (profile === undefined) continue;
    profileRepairs.push({ siteId, siteRoot: entry.siteRoot, profile });
    if (
      readJudgedRepairRounds(entry.siteRoot).some(
        (round) => round.cycle_key === cycleKey,
      )
    ) {
      throw new GateHalt(
        "REVIEW_PROFILE_BOUND",
        `site=${siteId}: second judged profile repair in cycle ${String(cycleKey)} (peer=${profile.peer} kind=${profile.page_kind} region=${profile.region})`,
      );
    }
  }

  // Pair coverage (D12): every pair of sites sharing a sitemap page kind, per
  // region, is covered by a review holding a P2 result for that kind and region
  // whose compared_with names the other site at its current capture hash while
  // the covering site's own capture is current.
  const sitemapKinds = new Map<string, Set<string>>();
  for (const siteId of siteIds) {
    const pages = await readSitemap(
      siteArtifactRoot(networkId, siteId),
      siteId,
    );
    sitemapKinds.set(siteId, new Set(pages.map((page) => page.page_kind)));
  }
  const currentCaptureHash = new Map<string, string>();
  for (const siteId of siteIds) {
    currentCaptureHash.set(
      siteId,
      hashFile(
        path.join(
          siteArtifactRoot(networkId, siteId),
          "08-review",
          "capture",
          "manifest.json",
        ),
      ),
    );
  }
  const p2Coverage: PairCoverage[] = [];
  for (let left = 0; left < siteIds.length; left += 1) {
    for (let right = left + 1; right < siteIds.length; right += 1) {
      const a = siteIds[left];
      const b = siteIds[right];
      const shared = [...(sitemapKinds.get(a) ?? new Set<string>())].filter(
        (kind) => sitemapKinds.get(b)?.has(kind),
      );
      for (const pageKind of shared) {
        for (const region of REVIEW_REGIONS) {
          const covering = [a, b].find((candidate) => {
            const entry = reviews.get(candidate);
            if (entry === undefined) return false;
            if (!captureCurrent(entry.siteRoot, entry.review)) return false;
            return entry.review.p2.some(
              (p2) =>
                p2.page_kind === pageKind &&
                p2.region === region &&
                p2.compared_with.some(
                  (peer) =>
                    peer.site_id === (candidate === a ? b : a) &&
                    peer.capture_manifest_hash ===
                      currentCaptureHash.get(candidate === a ? b : a),
                ),
            );
          });
          if (covering === undefined) {
            throw new GateHalt(
              "P2_COVERAGE_MISSING",
              `sites=${a},${b} page_kind=${pageKind} region=${region}`,
            );
          }
          p2Coverage.push({
            sites: [a, b],
            page_kind: pageKind as PairCoverage["page_kind"],
            region,
            covered_by: covering,
          });
        }
      }
    }
  }

  const repairs = mergeReviewFindings(networkId, siteIds, reviews, pinned);

  // network-variety-review (D7/D8/D10): once any site carries a saved
  // homepage design the gate consumes the review's variety findings before
  // the envelope. Order inside the block is fixed (N3): coverage, staleness,
  // merge, then the request/blocked writes — every halt below leaves no
  // envelope. Every request or blocked row also lands one operator-produced
  // 'design' repair entry so the outcome holds the gate without dispatching
  // a rendered-review worker.
  const designRepairs: RenderedReviewEnvelope["repairs"] = [];
  const designedSiteIds = siteIds.filter((siteId) =>
    hasSitePackage(siteArtifactRoot(networkId, siteId)),
  );
  const sameDesignNamed = new Set<string>();
  if (designedSiteIds.length > 0) {
    const findingsPath = varietyFindingsPath(networkRoot);
    if (!existsSync(findingsPath)) {
      throw new GateHalt(
        "VARIETY_FINDINGS_MISSING",
        `${findingsPath}: required when a site is designed`,
      );
    }
    let findings: VarietyFindings;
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
    if (!varietyCoverageComplete(findings, siteIds)) {
      throw new GateHalt(
        "VARIETY_COVERAGE_MISSING",
        `${findingsPath}: expected every unordered pair of network sites exactly once`,
      );
    }
    for (const siteId of findings.sites) {
      if (findings.capture_manifest_hashes[siteId] !== currentCaptureHash.get(siteId)) {
        throw new GateHalt(
          "VARIETY_FINDINGS_STALE",
          `site=${siteId}: capture hash in ${findingsPath} differs from the current capture manifest`,
        );
      }
    }
    for (const pair of findings.pairs) {
      if (pair.same_design) {
        for (const siteId of pair.sites) sameDesignNamed.add(siteId);
      }
    }
    const mergeSites = new Map<string, { repairs_used: number; revision: number }>();
    for (const siteId of findings.sites) {
      const siteRoot = siteArtifactRoot(networkId, siteId);
      if (!hasSitePackage(siteRoot)) continue;
      const manifest = parseSitePackage(
        readFileSync(path.join(siteRoot, SITE_PACKAGE_DIR, "manifest.json"), "utf8"),
      );
      mergeSites.set(siteId, {
        repairs_used: manifest.repairs_used,
        revision: manifest.revision,
      });
    }
    const merged = mergeVarietyFindings(findings, mergeSites);
    for (const [siteId, request] of merged.requests) {
      const body: DesignReviewRequest = {
        reasons: request.reasons,
        pairs: request.pairs,
        source: "homepage-variety",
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
        spec_path: "08-review/variety-findings.json",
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
        spec_path: "08-review/variety-findings.json",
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
          merged.blocked.map((row) => ({ ...row, at })),
        ),
        BLOCKED_VARIETY_ROWS_SCHEMA,
      );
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
  // The receipt lands where the readers bind it: report_dir/run_dir when
  // declared, else dirname(outputs.log_path)/<gate id> (shared derivation).
  const envelopePath = path.join(
    gateRunDir(gateHandoff as { id: string; phase?: string; outputs?: Record<string, unknown> }),
    "repairs.json",
  );
  await writeJsonAtomic(envelopePath, envelope, ENVELOPE_SCHEMA);

  // network-variety-review (D9): a passing verify accepts each designed site
  // no same_design pair named — the envelope is written, so acceptance can
  // cite it as the review record. Paired sites keep acceptance: null.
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
          review_record: "08-review/repairs.json",
        },
      },
      { type: "object" },
    );
  }

  // D4: the bound record lands only after the envelope — a pre-envelope halt
  // records nothing, and the record proves a repair was emitted.
  for (const { siteRoot, profile } of profileRepairs) {
    const rounds = readJudgedRepairRounds(siteRoot);
    rounds.push({
      cycle_key: cycleKey,
      gate_handoff_id: gateId,
      peer: profile.peer,
      page_kind: profile.page_kind,
      region: profile.region,
      recorded_at: new Date().toISOString(),
    });
    await writeJsonAtomic(
      judgedRepairsPath(siteRoot),
      { schema: "1.0.0", rounds },
      JUDGED_REPAIRS_SCHEMA,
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
    const logPath = resolveRepoPathField(gateLog);
    await mkdir(path.dirname(logPath), { recursive: true });
    // Log-facts contract log: frontmatter facts first, the JSON stamp line as
    // the body. The body's "status":"completed" matches neither consumer
    // HALT/failed regex, and no status: key appears in the frontmatter.
    await writeFile(
      logPath,
      "---\n"
        + "skill: " + GATE_LOG_SKILL + "\n"
        + "result: DONE\n"
        + "coverage: complete\n"
        + "---\n"
        + JSON.stringify({
          status: "completed",
          gate: "network-review-verify",
          gate_handoff_id: gateId,
          repairs: repairs.length,
        }) + "\n",
    );
  }

  return envelope;
}

const main = async (): Promise<void> => {
  const [networkId, gateHandoffPath] = process.argv.slice(2);
  if (!networkId || !gateHandoffPath) {
    process.stderr.write(
      "usage: verify-rendered-review.ts <network_id> <gate_handoff_path>\n",
    );
    process.exit(2);
  }
  const envelope = await verifyRenderedReview(networkId, gateHandoffPath);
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
