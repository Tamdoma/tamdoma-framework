// Review records for the rendered-site review (satellite-review design.md,
// "Site review and envelope"). The rendered-satellite-review phase subroutine is
// the single writer of site-review.json; verify-rendered-review is the single
// writer of repairs.json; blueprint-route and live-replay read both verbatim.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  PAGE_KINDS,
  type PageKind,
} from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";
import {
  VARIANT_SLOTS,
  type VariantSlot,
} from "../../dev-render-satellite/scripts/variant-assignment";
import { writeJsonAtomic } from "./atomic-write";
import type { CaptureState } from "./satellite-site-capture";
import { buildRecordPath } from "./build-record";
import siteReviewSchema from "./site-review.schema.json";
import varietyFindingsSchema from "./variety-findings.schema.json";
import { treeHash, treeHashSync } from "./tree-hash";

export const REVIEW_RECORD_SCHEMA_VERSION = "1.0.0";

export interface Evidence {
  capture_path: string;
  selector: string | null;
  note: string;
}

export interface P1Result {
  url_path: string;
  width: 360 | 390 | 1024 | 1440;
  state: CaptureState; // records predating site-nav parse as "default"
  result: "pass" | "fail";
  evidence: Evidence[]; // a fail has one or more entries
}

export type ReviewRegion = "chrome" | "main";

export interface P2Comparison {
  site_id: string;
  capture_manifest_hash: string;
}

export interface P2Result {
  page_kind: PageKind;
  region: ReviewRegion;
  result: "pass" | "fail";
  compared_with: P2Comparison[];
  evidence: Evidence[];
}

export interface PairCoverage {
  sites: [string, string]; // site ids in config order
  page_kind: PageKind;
  region: ReviewRegion;
  covered_by: string; // the site whose fresh review holds the covering P2 result
}

// review-profile-teeth: a judged look-alike fail names the peer capture the
// page was compared with; every profile must name a failed p2 entry that
// compared against that peer at the same kind/region.
export interface FindingProfile {
  peer: string;
  page_kind: PageKind;
  region: ReviewRegion;
  capture_path: string;
  peer_capture_path: string;
}

export type ReviewFinding =
  | {
      kind: "assignment";
      slots: Partial<Record<VariantSlot, string>>;
      failure: string;
      profile?: FindingProfile;
    }
  | {
      kind: "module_defect";
      slot: VariantSlot;
      module: string;
      url_path: string;
      failure: string;
    }
  | { kind: "page_content"; url_path: string; failure: string }
  | {
      kind: "photo";
      photos_path: string;
      entry_index: number;
      failure: string;
    }
  | { kind: "chrome"; field: string; failure: string };

export interface SiteReview {
  _schema_version: typeof REVIEW_RECORD_SCHEMA_VERSION;
  site_id: string;
  build_record_hash: string; // sha256 of 07-build/build-record.json bytes
  dist_tree_hash: string;
  capture_manifest_hash: string;
  review_session_id: string;
  p1: P1Result[];
  p2: P2Result[];
  result: "pass" | "fail";
  findings: ReviewFinding[];
}

export interface ReviewResult {
  site_id: string;
  result: "pass" | "fail";
  evidence_path: string; // the site review
  build_record_hash: string;
  dist_tree_hash: string;
  capture_manifest_hash: string;
}

// network-variety-review F1: a same-design outcome holds the gate as an
// operator-produced entry — producer 'operator' excludes it from batch-lane
// dispatch while repairs.length still blocks advance-phase; judgment is the
// OPERATOR_DISPOSITION label. spec_path stays required: the envelope's C3
// readers normalize it away but the field names the findings file the actor
// repairs against.
export type RenderedRepairEntry =
  | {
      unit_id: string;
      path: string;
      kind: "assignment" | "chrome";
      items: Extract<ReviewFinding, { kind: "assignment" | "chrome" }>[];
      spec_path: string;
      producer?: "operator";
      judgment?: string;
    }
  | {
      unit_id: string;
      path: string;
      kind: "design";
      items: { reasons: string[]; pairs?: [string, string][] }[];
      spec_path: string;
      producer?: "operator";
      judgment?: string;
    };

export interface RenderedReviewEnvelope {
  blueprint: "satellite-network-v2";
  output_dir: string;
  units_per_batch: 10;
  gate_handoff_id: string;
  repairs: RenderedRepairEntry[];
  review_results: ReviewResult[]; // one entry per site, peers included
  p2_coverage: PairCoverage[]; // top-level, one entry per covered pair, kind and region
}

export type ReviewFreshness = "fresh" | "missing" | "stale";

export type ReviewRecordHaltCode =
  | "SITE_REVIEW_INVALID"
  | "REVIEW_ENVELOPE_INVALID";

export class ReviewRecordHalt extends Error {
  readonly code: ReviewRecordHaltCode;
  readonly field: string;

  constructor(code: ReviewRecordHaltCode, field: string, detail: string) {
    super(`${code}: ${field}: ${detail}`);
    this.name = "ReviewRecordHalt";
    this.code = code;
    this.field = field;
  }
}

export function siteReviewPath(siteRoot: string): string {
  return path.join(siteRoot, "08-review", "site-review.json");
}

const captureManifestPath = (siteRoot: string): string =>
  path.join(siteRoot, "08-review", "capture", "manifest.json");

const reviewEnvelopePath = (networkRoot: string): string =>
  path.join(networkRoot, "08-review", "repairs.json");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isSha256 = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{64}$/.test(value);

const requireString = (
  value: Record<string, unknown>,
  key: string,
  field: string,
): string => {
  const entry = value[key];
  if (typeof entry !== "string" || entry === "") {
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      field,
      entry === undefined
        ? "missing"
        : `expected non-empty string, got ${JSON.stringify(entry)}`,
    );
  }
  return entry;
};

const requireSha256 = (
  value: Record<string, unknown>,
  key: string,
  field: string,
): string => {
  const entry = value[key];
  if (!isSha256(entry)) {
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      field,
      entry === undefined
        ? "missing"
        : `expected sha256 hex, got ${JSON.stringify(entry)}`,
    );
  }
  return entry;
};

const requireResult = (
  value: Record<string, unknown>,
  key: string,
  field: string,
): "pass" | "fail" => {
  const entry = value[key];
  if (entry !== "pass" && entry !== "fail") {
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      field,
      `expected pass|fail, got ${JSON.stringify(entry)}`,
    );
  }
  return entry;
};

const parseEvidence = (value: unknown, field: string): Evidence[] => {
  if (!Array.isArray(value)) {
    throw new ReviewRecordHalt("SITE_REVIEW_INVALID", field, "expected array");
  }
  return value.map((entry, index): Evidence => {
    const itemField = `${field}[${index}]`;
    if (!isRecord(entry))
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        itemField,
        "expected object",
      );
    const capturePath = entry.capture_path;
    if (typeof capturePath !== "string" || capturePath === "") {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${itemField}.capture_path`,
        "missing",
      );
    }
    const selector = entry.selector;
    if (selector !== null && typeof selector !== "string") {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${itemField}.selector`,
        `expected string|null, got ${JSON.stringify(selector)}`,
      );
    }
    const note = entry.note;
    if (typeof note !== "string") {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${itemField}.note`,
        "missing",
      );
    }
    return { capture_path: capturePath, selector: selector ?? null, note };
  });
};

const requireEvidenceOnFail = (
  result: "pass" | "fail",
  evidence: Evidence[],
  field: string,
): void => {
  if (result === "fail" && evidence.length === 0) {
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      field,
      "a fail requires one or more evidence entries",
    );
  }
};

const parseP1 = (value: unknown): P1Result[] => {
  if (!Array.isArray(value))
    throw new ReviewRecordHalt("SITE_REVIEW_INVALID", "p1", "expected array");
  return value.map((entry, index): P1Result => {
    const field = `p1[${index}]`;
    if (!isRecord(entry))
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        field,
        "expected object",
      );
    const urlPath = entry.url_path;
    if (typeof urlPath !== "string" || urlPath === "") {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.url_path`,
        "missing",
      );
    }
    if (
      entry.width !== 360 &&
      entry.width !== 390 &&
      entry.width !== 1024 &&
      entry.width !== 1440
    ) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.width`,
        `expected 360|390|1024|1440, got ${JSON.stringify(entry.width)}`,
      );
    }
    const state = entry.state === undefined ? "default" : entry.state;
    if (
      state !== "default" &&
      state !== "menu-open" &&
      state !== "scrolled" &&
      state !== "anchor" &&
      state !== "header"
    ) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.state`,
        `expected default|menu-open|scrolled|anchor|header, got ${JSON.stringify(state)}`,
      );
    }
    const result = requireResult(entry, "result", `${field}.result`);
    const evidence = parseEvidence(entry.evidence, `${field}.evidence`);
    requireEvidenceOnFail(result, evidence, `${field}.evidence`);
    return { url_path: urlPath, width: entry.width, state, result, evidence };
  });
};

const parseP2 = (value: unknown): P2Result[] => {
  if (!Array.isArray(value))
    throw new ReviewRecordHalt("SITE_REVIEW_INVALID", "p2", "expected array");
  return value.map((entry, index): P2Result => {
    const field = `p2[${index}]`;
    if (!isRecord(entry))
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        field,
        "expected object",
      );
    const pageKind = entry.page_kind;
    if (
      typeof pageKind !== "string" ||
      !(PAGE_KINDS as readonly string[]).includes(pageKind)
    ) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.page_kind`,
        `unknown kind ${JSON.stringify(pageKind)}`,
      );
    }
    const region = entry.region;
    if (region !== "chrome" && region !== "main") {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.region`,
        `expected chrome|main, got ${JSON.stringify(region)}`,
      );
    }
    const result = requireResult(entry, "result", `${field}.result`);
    const comparedWith = entry.compared_with;
    if (!Array.isArray(comparedWith)) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.compared_with`,
        "expected array",
      );
    }
    const comparisons = comparedWith.map((comparison, cIndex): P2Comparison => {
      const cField = `${field}.compared_with[${cIndex}]`;
      if (!isRecord(comparison))
        throw new ReviewRecordHalt(
          "SITE_REVIEW_INVALID",
          cField,
          "expected object",
        );
      return {
        site_id: requireString(comparison, "site_id", `${cField}.site_id`),
        capture_manifest_hash: requireSha256(
          comparison,
          "capture_manifest_hash",
          `${cField}.capture_manifest_hash`,
        ),
      };
    });
    const evidence = parseEvidence(entry.evidence, `${field}.evidence`);
    requireEvidenceOnFail(result, evidence, `${field}.evidence`);
    return {
      page_kind: pageKind as PageKind,
      region,
      result,
      compared_with: comparisons,
      evidence,
    };
  });
};

export const parseFindingProfile = (
  value: unknown,
  field: string,
): FindingProfile => {
  if (!isRecord(value)) {
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      field,
      `expected object, got ${JSON.stringify(value)}`,
    );
  }
  const pageKind = value.page_kind;
  if (
    typeof pageKind !== "string" ||
    !(PAGE_KINDS as readonly string[]).includes(pageKind)
  ) {
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      `${field}.page_kind`,
      pageKind === undefined
        ? "missing"
        : `unknown kind ${JSON.stringify(pageKind)}`,
    );
  }
  const region = value.region;
  if (region !== "chrome" && region !== "main") {
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      `${field}.region`,
      region === undefined
        ? "missing"
        : `expected chrome|main, got ${JSON.stringify(region)}`,
    );
  }
  return {
    peer: requireString(value, "peer", `${field}.peer`),
    page_kind: pageKind as PageKind,
    region,
    capture_path: requireString(value, "capture_path", `${field}.capture_path`),
    peer_capture_path: requireString(
      value,
      "peer_capture_path",
      `${field}.peer_capture_path`,
    ),
  };
};

// A profile finding is the record of a judged fail: the p2 entry it names
// must exist, have failed, and have compared against that peer.
const requireProfileP2Entry = (
  findings: ReviewFinding[],
  p2: P2Result[],
): void => {
  findings.forEach((finding, index) => {
    if (finding.kind !== "assignment" || finding.profile === undefined) return;
    const profile = finding.profile;
    const match = p2.some(
      (entry) =>
        entry.page_kind === profile.page_kind &&
        entry.region === profile.region &&
        entry.result === "fail" &&
        entry.compared_with.some((peer) => peer.site_id === profile.peer),
    );
    if (!match) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `findings[${index}].profile`,
        `no failed p2 entry at ${profile.page_kind}/${profile.region} compared with ${profile.peer}`,
      );
    }
  });
};

const parseFinding = (entry: unknown, index: number): ReviewFinding => {
  const field = `findings[${index}]`;
  if (!isRecord(entry))
    throw new ReviewRecordHalt("SITE_REVIEW_INVALID", field, "expected object");
  const kind = entry.kind;
  if (kind === "assignment") {
    const slots = entry.slots;
    if (!isRecord(slots))
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.slots`,
        "missing",
      );
    const parsed: Partial<Record<VariantSlot, string>> = {};
    for (const [slot, module] of Object.entries(slots)) {
      if (!(VARIANT_SLOTS as readonly string[]).includes(slot)) {
        throw new ReviewRecordHalt(
          "SITE_REVIEW_INVALID",
          `${field}.slots.${slot}`,
          `unknown slot ${slot}`,
        );
      }
      if (typeof module !== "string" || module === "") {
        throw new ReviewRecordHalt(
          "SITE_REVIEW_INVALID",
          `${field}.slots.${slot}`,
          `expected non-empty module id, got ${JSON.stringify(module)}`,
        );
      }
      parsed[slot as VariantSlot] = module;
    }
    return {
      kind: "assignment",
      slots: parsed,
      failure: requireString(entry, "failure", `${field}.failure`),
      ...(entry.profile === undefined
        ? {}
        : { profile: parseFindingProfile(entry.profile, `${field}.profile`) }),
    };
  }
  if (kind === "module_defect") {
    const slot = entry.slot;
    if (
      typeof slot !== "string" ||
      !(VARIANT_SLOTS as readonly string[]).includes(slot)
    ) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.slot`,
        `unknown slot ${JSON.stringify(slot)}`,
      );
    }
    return {
      kind: "module_defect",
      slot: slot as VariantSlot,
      module: requireString(entry, "module", `${field}.module`),
      url_path: requireString(entry, "url_path", `${field}.url_path`),
      failure: requireString(entry, "failure", `${field}.failure`),
    };
  }
  if (kind === "page_content") {
    return {
      kind: "page_content",
      url_path: requireString(entry, "url_path", `${field}.url_path`),
      failure: requireString(entry, "failure", `${field}.failure`),
    };
  }
  if (kind === "photo") {
    const entryIndex = entry.entry_index;
    if (
      typeof entryIndex !== "number" ||
      !Number.isInteger(entryIndex) ||
      entryIndex < 0
    ) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.entry_index`,
        entryIndex === undefined
          ? "missing"
          : `expected non-negative integer, got ${JSON.stringify(entryIndex)}`,
      );
    }
    return {
      kind: "photo",
      photos_path: requireString(entry, "photos_path", `${field}.photos_path`),
      entry_index: entryIndex,
      failure: requireString(entry, "failure", `${field}.failure`),
    };
  }
  if (kind === "chrome") {
    return {
      kind: "chrome",
      field: requireString(entry, "field", `${field}.field`),
      failure: requireString(entry, "failure", `${field}.failure`),
    };
  }
  throw new ReviewRecordHalt(
    "SITE_REVIEW_INVALID",
    `${field}.kind`,
    `unknown kind ${JSON.stringify(kind)}`,
  );
};

export async function writeSiteReview(
  siteRoot: string,
  review: SiteReview,
): Promise<void> {
  await writeJsonAtomic(siteReviewPath(siteRoot), review, siteReviewSchema);
}

export async function parseSiteReview(siteRoot: string): Promise<SiteReview> {
  const filePath = siteReviewPath(siteRoot);
  let value: unknown;
  try {
    value = JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      "file",
      `${filePath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return parseSiteReviewValue(value);
}

export function parseSiteReviewValue(value: unknown): SiteReview {
  if (!isRecord(value))
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      "root",
      "expected object",
    );
  if (value._schema_version !== REVIEW_RECORD_SCHEMA_VERSION) {
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      "_schema_version",
      `expected ${REVIEW_RECORD_SCHEMA_VERSION}, got ${JSON.stringify(value._schema_version)}`,
    );
  }
  const findings = value.findings;
  if (!Array.isArray(findings))
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      "findings",
      "expected array",
    );
  const p2 = parseP2(value.p2);
  const parsedFindings = findings.map((entry, index) =>
    parseFinding(entry, index),
  );
  requireProfileP2Entry(parsedFindings, p2);
  return {
    _schema_version: REVIEW_RECORD_SCHEMA_VERSION,
    site_id: requireString(value, "site_id", "site_id"),
    build_record_hash: requireSha256(
      value,
      "build_record_hash",
      "build_record_hash",
    ),
    dist_tree_hash: requireSha256(value, "dist_tree_hash", "dist_tree_hash"),
    capture_manifest_hash: requireSha256(
      value,
      "capture_manifest_hash",
      "capture_manifest_hash",
    ),
    review_session_id: requireString(
      value,
      "review_session_id",
      "review_session_id",
    ),
    p1: parseP1(value.p1),
    p2,
    result: requireResult(value, "result", "result"),
    findings: parsedFindings,
  };
}

const requireEnvelopeField = (
  value: Record<string, unknown>,
  field: string,
): unknown => {
  const entry = value[field];
  if (entry === undefined)
    throw new ReviewRecordHalt("REVIEW_ENVELOPE_INVALID", field, "missing");
  return entry;
};

const parseReviewResult = (entry: unknown, index: number): ReviewResult => {
  const field = `review_results[${index}]`;
  if (!isRecord(entry))
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      field,
      "expected object",
    );
  const result = entry.result;
  if (result !== "pass" && result !== "fail") {
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      `${field}.result`,
      `expected pass|fail, got ${JSON.stringify(result)}`,
    );
  }
  const evidencePath = entry.evidence_path;
  if (typeof evidencePath !== "string" || evidencePath === "") {
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      `${field}.evidence_path`,
      "missing",
    );
  }
  const siteId = entry.site_id;
  if (typeof siteId !== "string" || siteId === "") {
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      `${field}.site_id`,
      "missing",
    );
  }
  for (const hashField of [
    "build_record_hash",
    "dist_tree_hash",
    "capture_manifest_hash",
  ] as const) {
    if (!isSha256(entry[hashField])) {
      throw new ReviewRecordHalt(
        "REVIEW_ENVELOPE_INVALID",
        `${field}.${hashField}`,
        `expected sha256 hex, got ${JSON.stringify(entry[hashField])}`,
      );
    }
  }
  return entry as unknown as ReviewResult;
};

const parsePairCoverage = (entry: unknown, index: number): PairCoverage => {
  const field = `p2_coverage[${index}]`;
  if (!isRecord(entry))
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      field,
      "expected object",
    );
  const sites = entry.sites;
  if (
    !Array.isArray(sites) ||
    sites.length !== 2 ||
    sites.some((site) => typeof site !== "string" || site === "")
  ) {
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      `${field}.sites`,
      "expected [site_id, site_id]",
    );
  }
  const pageKind = entry.page_kind;
  if (
    typeof pageKind !== "string" ||
    !(PAGE_KINDS as readonly string[]).includes(pageKind)
  ) {
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      `${field}.page_kind`,
      `unknown kind ${JSON.stringify(pageKind)}`,
    );
  }
  const region = entry.region;
  if (region !== "chrome" && region !== "main") {
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      `${field}.region`,
      `expected chrome|main, got ${JSON.stringify(region)}`,
    );
  }
  const coveredBy = entry.covered_by;
  if (typeof coveredBy !== "string" || coveredBy === "") {
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      `${field}.covered_by`,
      "missing",
    );
  }
  return {
    sites: sites as [string, string],
    page_kind: pageKind as PageKind,
    region,
    covered_by: coveredBy,
  };
};

// Validates only the domain-owned top-level keys review_results and p2_coverage;
// the C3 fields are validated by repairs-envelope.ts and pass through here.
export function parseReviewEnvelopeValue(
  value: unknown,
): RenderedReviewEnvelope {
  if (!isRecord(value))
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      "root",
      "expected object",
    );
  const reviewResults = requireEnvelopeField(value, "review_results");
  if (!Array.isArray(reviewResults))
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      "review_results",
      "expected array",
    );
  const p2Coverage = requireEnvelopeField(value, "p2_coverage");
  if (!Array.isArray(p2Coverage))
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      "p2_coverage",
      "expected array",
    );
  return {
    ...value,
    review_results: reviewResults.map((entry, index) =>
      parseReviewResult(entry, index),
    ),
    p2_coverage: p2Coverage.map((entry, index) =>
      parsePairCoverage(entry, index),
    ),
  } as RenderedReviewEnvelope;
}

export async function parseReviewEnvelope(
  networkRoot: string,
): Promise<RenderedReviewEnvelope> {
  const filePath = reviewEnvelopePath(networkRoot);
  let value: unknown;
  try {
    value = JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    throw new ReviewRecordHalt(
      "REVIEW_ENVELOPE_INVALID",
      "file",
      `${filePath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return parseReviewEnvelopeValue(value);
}

export const hashFileBytes = async (filePath: string): Promise<string> => {
  const bytes = existsSync(filePath)
    ? await readFile(filePath)
    : Buffer.from("");
  return createHash("sha256").update(bytes).digest("hex");
};

export const treeHashOrEmpty = async (dirPath: string): Promise<string> =>
  existsSync(dirPath)
    ? treeHash(dirPath, [])
    : createHash("sha256").update("").digest("hex");

interface ComparedPeer {
  site_id: string;
  capture_manifest_hash: string;
}

// Lenient read of the peer terms a stored review was judged against. A review
// that is unreadable or malformed here returns null so freshness goes stale
// instead of skipping the peer hash check.
const comparedPeerHashes = (text: string): ComparedPeer[] | null => {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(value) || !Array.isArray(value.p2)) return null;
  const peers: ComparedPeer[] = [];
  for (const entry of value.p2) {
    if (!isRecord(entry) || !Array.isArray(entry.compared_with)) return null;
    for (const peer of entry.compared_with) {
      if (
        !isRecord(peer) ||
        typeof peer.site_id !== "string" ||
        typeof peer.capture_manifest_hash !== "string"
      ) {
        return null;
      }
      peers.push({
        site_id: peer.site_id,
        capture_manifest_hash: peer.capture_manifest_hash,
      });
    }
  }
  return peers;
};

// Peers are siblings of siteRoot under the network root. A peer manifest
// missing on disk hashes as empty, which can never equal a real sha256, so
// absence drifts to stale without a special case.
const peerManifestPath = (siteRoot: string, peerSiteId: string): string =>
  captureManifestPath(path.join(path.dirname(siteRoot), peerSiteId));

const peerManifestsFresh = (
  siteRoot: string,
  peers: ComparedPeer[],
  liveHash: (peerManifest: string) => string,
): boolean =>
  peers.every(
    (peer) =>
      liveHash(peerManifestPath(siteRoot, peer.site_id)) ===
      peer.capture_manifest_hash,
  );

export async function reviewFreshness(
  siteRoot: string,
  result: ReviewResult | null,
): Promise<ReviewFreshness> {
  if (result === null) return "missing";
  const reviewFile = siteReviewPath(siteRoot);
  if (!existsSync(reviewFile)) return "missing";
  const [buildRecordHash, distTreeHash, captureManifestHash, reviewText] =
    await Promise.all([
      hashFileBytes(buildRecordPath(siteRoot)),
      treeHashOrEmpty(path.join(siteRoot, "07-build", "dist")),
      hashFileBytes(captureManifestPath(siteRoot)),
      readFile(reviewFile, "utf8"),
    ]);
  const own = freshnessFromHashes(result, {
    buildRecordHash,
    distTreeHash,
    captureManifestHash,
  });
  if (own !== "fresh") return own;
  const peers = comparedPeerHashes(reviewText);
  if (peers === null) return "stale";
  const checks = await Promise.all(
    peers.map(
      async (peer) =>
        (await hashFileBytes(peerManifestPath(siteRoot, peer.site_id))) ===
        peer.capture_manifest_hash,
    ),
  );
  return checks.every(Boolean) ? "fresh" : "stale";
}

const freshnessFromHashes = (
  result: ReviewResult,
  current: {
    buildRecordHash: string;
    distTreeHash: string;
    captureManifestHash: string;
  },
): ReviewFreshness =>
  current.buildRecordHash === result.build_record_hash &&
  current.distTreeHash === result.dist_tree_hash &&
  current.captureManifestHash === result.capture_manifest_hash
    ? "fresh"
    : "stale";

const hashFileBytesSync = (filePath: string): string =>
  createHash("sha256")
    .update(existsSync(filePath) ? readFileSync(filePath) : Buffer.from(""))
    .digest("hex");

const treeHashOrEmptySync = (dirPath: string): string =>
  existsSync(dirPath)
    ? treeHashSync(dirPath, [])
    : createHash("sha256").update("").digest("hex");

// Synchronous twin of reviewFreshness for the status-report gather path.
export function reviewFreshnessSync(
  siteRoot: string,
  result: ReviewResult | null,
): ReviewFreshness {
  if (result === null) return "missing";
  const reviewFile = siteReviewPath(siteRoot);
  if (!existsSync(reviewFile)) return "missing";
  const own = freshnessFromHashes(result, {
    buildRecordHash: hashFileBytesSync(buildRecordPath(siteRoot)),
    distTreeHash: treeHashOrEmptySync(path.join(siteRoot, "07-build", "dist")),
    captureManifestHash: hashFileBytesSync(captureManifestPath(siteRoot)),
  });
  if (own !== "fresh") return own;
  const peers = comparedPeerHashes(readFileSync(reviewFile, "utf8"));
  if (peers === null) return "stale";
  return peerManifestsFresh(siteRoot, peers, hashFileBytesSync)
    ? "fresh"
    : "stale";
}

// ---------------------------------------------------------------------------
// network-variety-review (plan D5/D6): the shared variety findings schema and
// its boundary parser. The rendered-satellite-variety subroutine writes
// 08-review/variety-findings.json; verify parses it back through
// parseVarietyFindings and turns same_design pairs into design-review
// requests (DesignReviewRequest, plan D8).
// ---------------------------------------------------------------------------

export const VARIETY_FINDINGS_SCHEMA_VERSION = "1.0.0";
export const VARIETY_FINDINGS_FILENAME = "variety-findings.json";
export const VARIETY_SPEC_FILENAME = "variety-spec.json";

export const varietyFindingsPath = (networkRoot: string): string =>
  path.join(networkRoot, "08-review", VARIETY_FINDINGS_FILENAME);

export interface VarietyPair {
  sites: [string, string];
  same_design: boolean;
  reasons: Record<string, string>;
}

export interface VarietyFindings {
  _schema_version: "1.0.0";
  review_session_id: string;
  sites: string[];
  capture_manifest_hashes: Record<string, string>;
  pairs: VarietyPair[];
}

export interface DesignReviewRequest {
  reasons: string[];
  pairs: [string, string][];
  source: "homepage-variety";
}

const VARIETY_REASON_ASPECTS = [
  "composition",
  "type",
  "colour",
  "imagery",
] as const;

// A function declaration, not a const arrow: only declared never-returning
// functions close the guard branches for the control-flow analysis.
function varietyInvalid(field: string, detail: string): never {
  throw new Error(`variety findings invalid: ${field}: ${detail}`);
}

export function parseVarietyFindings(raw: unknown): VarietyFindings {
  if (!isRecord(raw)) varietyInvalid("root", "expected object");
  if (raw._schema_version !== VARIETY_FINDINGS_SCHEMA_VERSION) {
    varietyInvalid(
      "_schema_version",
      `expected ${VARIETY_FINDINGS_SCHEMA_VERSION}, got ${JSON.stringify(raw._schema_version)}`,
    );
  }
  const reviewSessionId = raw.review_session_id;
  if (typeof reviewSessionId !== "string" || reviewSessionId === "") {
    varietyInvalid("review_session_id", "expected non-empty string");
  }
  const sitesValue = raw.sites;
  if (!Array.isArray(sitesValue)) {
    varietyInvalid("sites", "expected array");
  }
  const sites = sitesValue.map((site: unknown): string => {
    if (typeof site !== "string" || site === "") {
      varietyInvalid("sites", "expected non-empty string entries");
    }
    return site;
  });
  const siteSet = new Set(sites);
  const hashEntries = raw.capture_manifest_hashes;
  if (!isRecord(hashEntries)) {
    varietyInvalid("capture_manifest_hashes", "expected object");
  }
  const captureManifestHashes: Record<string, string> = {};
  for (const [siteId, hash] of Object.entries(hashEntries)) {
    if (!siteSet.has(siteId)) {
      varietyInvalid(
        `capture_manifest_hashes.${siteId}`,
        "site not listed in sites",
      );
    }
    if (!isSha256(hash)) {
      varietyInvalid(
        `capture_manifest_hashes.${siteId}`,
        `expected sha256 hex, got ${JSON.stringify(hash)}`,
      );
    }
    captureManifestHashes[siteId] = hash;
  }
  const pairsValue = raw.pairs;
  if (!Array.isArray(pairsValue)) varietyInvalid("pairs", "expected array");
  const pairs = pairsValue.map(
    (entry: unknown, index: number): VarietyPair => {
      const field = `pairs[${index}]`;
      if (!isRecord(entry)) varietyInvalid(field, "expected object");
      const pairSites = entry.sites;
      if (
        !Array.isArray(pairSites) ||
        pairSites.length !== 2 ||
        (pairSites as unknown[]).some(
          (site: unknown) => typeof site !== "string" || site === "",
        )
      ) {
        varietyInvalid(`${field}.sites`, "expected [site_id, site_id]");
      }
      const [first, second] = pairSites as [string, string];
      if (first === second) {
        varietyInvalid(`${field}.sites`, "a pair must name two different sites");
      }
      for (const site of pairSites) {
        if (!siteSet.has(site)) {
          varietyInvalid(
            `${field}.sites`,
            `${JSON.stringify(site)} not listed in sites`,
          );
        }
      }
      if (typeof entry.same_design !== "boolean") {
        varietyInvalid(`${field}.same_design`, "expected boolean");
      }
      const reasonsValue = entry.reasons;
      if (!isRecord(reasonsValue)) {
        varietyInvalid(`${field}.reasons`, "expected object");
      }
      const reasons: Record<string, string> = {};
      for (const [aspect, text] of Object.entries(reasonsValue)) {
        if (!(VARIETY_REASON_ASPECTS as readonly string[]).includes(aspect)) {
          varietyInvalid(
            `${field}.reasons.${aspect}`,
            "unknown reason aspect",
          );
        }
        if (typeof text !== "string" || text === "") {
          varietyInvalid(
            `${field}.reasons.${aspect}`,
            "expected non-empty string",
          );
        }
        reasons[aspect] = text;
      }
      for (const aspect of VARIETY_REASON_ASPECTS) {
        if (reasons[aspect] === undefined) {
          varietyInvalid(`${field}.reasons.${aspect}`, "missing");
        }
      }
      return { sites: [first, second], same_design: entry.same_design, reasons };
    },
  );
  return {
    _schema_version: VARIETY_FINDINGS_SCHEMA_VERSION,
    review_session_id: reviewSessionId,
    sites,
    capture_manifest_hashes: captureManifestHashes,
    pairs,
  };
}

export function varietyCoverageComplete(findings: VarietyFindings, sites: readonly string[]): boolean {
  const listedSites: Set<string> = new Set(findings.sites);
  const pairs: Set<string> = new Set(
    findings.pairs.map((pair) => JSON.stringify([...pair.sites].sort())),
  );
  return findings.sites.length === sites.length
    && sites.every((site) => listedSites.has(site))
    && pairs.size === findings.pairs.length
    && pairs.size === sites.length * (sites.length - 1) / 2;
}

const sortedRecord = (value: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => left.localeCompare(right)),
  );

export async function writeVarietyFindings(
  networkRoot: string,
  findings: VarietyFindings,
): Promise<void> {
  // Canonical top-level key order is part of the record contract; the
  // literal is written sorted so the file stays stable across writers.
  await writeJsonAtomic(
    varietyFindingsPath(networkRoot),
    {
      _schema_version: findings._schema_version,
      capture_manifest_hashes: sortedRecord(findings.capture_manifest_hashes),
      pairs: findings.pairs,
      review_session_id: findings.review_session_id,
      sites: findings.sites,
    },
    varietyFindingsSchema,
  );
}
