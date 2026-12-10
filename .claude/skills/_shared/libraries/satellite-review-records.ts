// Review records for the rendered-site review (satellite-review design.md,
// "Site review and envelope"). The rendered-satellite-review phase subroutine is
// the single writer of site-review.json; verify-rendered-review is the single
// writer of repairs.json; blueprint-route and live-replay read both verbatim.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020";
import { load as loadYaml } from "js-yaml";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import { hashedAssetHref, loadPhotosFile } from "../../dev-render-satellite/scripts/photos-file";
import {
  PAGE_KINDS,
  type PageKind,
} from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";
import { reviewEnvelopePath } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import { writeJsonAtomic } from "./atomic-write";
import type { CaptureState } from "./satellite-site-capture";
import { buildRecordPath, parseBuildRecord } from "./build-record";
import {
  hasSitePackage,
  sitePackageHash,
  sitePackageHashSync,
} from "./site-design";
import siteReviewSchema from "./site-review.schema.json";
import varietyFindingsSchema from "./variety-findings.schema.json";
import { treeHash, treeHashSync } from "./tree-hash";

export const REVIEW_RECORD_SCHEMA_VERSION = "1.0.0";

export const PHOTO_RELEVANCE_RULE_VERSION = "1.4.0";

// One definition the placement lane (photo-gate.md, writer) and the rendered
// review (rendered-satellite-review.md, judge) state verbatim; check-photo-
// relevance-rule.ts refuses a drifted copy. Judged from bytes only — alt
// text, file names and prompts are never evidence.
export const PHOTO_RELEVANCE_RULE_TEXT =
  "A photo on a treatment or service page shows that treatment, its equipment, setting or result, and a generic wellness association fails; a setting or location photo passes only inside an identified setting or location section. A home page shows a credible spa or business setting and never presents stock as the actual clinic or staff. A location or landmark page shows the named place, its identity supported by what is visible plus page and provenance context. A different treatment, or an implied medical result the page does not claim, fails. Visible anatomy (hands, feet, digits, limbs, faces) and visible objects (stairs, furniture, equipment) are physically possible, and every object is shown as it really works: a malformed, missing, extra or merged body part, an object that could not exist, or a real object in a state, orientation, fit or use it cannot have in the scene shown, fails, while a real, physically possible condition within the site's subject, such as a bunion, wound, deformity or amputation, is not a defect. A visible hand or foot on the wrong side of the body fails. Before a pass, look at the whole image to count each person's limbs and find each hand's and foot's side from the limb it joins, then view each visible hand, foot and face in a crop of the image at its own pixels or larger and count the digits of each hand and foot there. Judge from the image bytes: alt text, file names and generation prompts are never evidence of content.";

// The rule a photo verdict was judged under. The default is the current
// rule; the key and the request fingerprint take another identity only in
// tests that prove a rule change re-judges.
export interface PhotoRuleIdentity {
  text: string;
  version: string;
}

export const PHOTO_RULE_IDENTITY: PhotoRuleIdentity = {
  text: PHOTO_RELEVANCE_RULE_TEXT,
  version: PHOTO_RELEVANCE_RULE_VERSION,
};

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

export interface PairCoverage {
  sites: [string, string]; // site ids in config order
  page_kind: PageKind;
  region: ReviewRegion;
  covered_by: string; // the site whose fresh review holds the covering P2 result
}

export type ReviewFinding =
  | { kind: "page_content"; url_path: string; failure: string }
  | {
      kind: "photo";
      photos_path: string;
      entry_index: number;
      failure: string;
    }
  | { kind: "chrome"; field: string; failure: string }
  | { kind: "design"; url_path: string; failure: string };

// One judged asset on one page (photo-relevance-review D1/D2): entry_index
// and asset_href key back into 06-images/photos.json and the emitted dist
// file, rule_version pins the verdict to PHOTO_RELEVANCE_RULE_VERSION, and
// shows is the judge's one-line account of what the image bytes present.
export interface PhotoVerdict {
  entry_index: number;
  url_path: string;
  asset_href: string;
  rule_version: string;
  result: "pass" | "fail";
  shows: string;
  input_key?: string; // photoInputKey of the inputs the verdict was judged on
  failure?: string; // a fail verdict's failed clause against what the bytes show
}

export interface SiteReview {
  _schema_version: typeof REVIEW_RECORD_SCHEMA_VERSION;
  site_id: string;
  build_record_hash: string; // sha256 of 07-build/build-record.json bytes
  dist_tree_hash: string;
  capture_manifest_hash: string;
  review_session_id: string;
  p1: P1Result[];
  result: "pass" | "fail";
  findings: ReviewFinding[];
  photos?: PhotoVerdict[];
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
      kind: "chrome";
      items: Extract<ReviewFinding, { kind: "chrome" }>[];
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
  | "REVIEW_ENVELOPE_INVALID"
  | "PHOTO_KEY_INPUT_INVALID"
  | "PHOTO_CARRY_INVALID"
  | "VARIETY_CARRY_INVALID"
  | "VARIETY_WRITE_STALE"
  | "VARIETY_WRITE_DUPLICATE";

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
      state !== "header" &&
      state !== "nav-groups"
    ) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.state`,
        `expected default|menu-open|scrolled|anchor|header|nav-groups, got ${JSON.stringify(state)}`,
      );
    }
    const result = requireResult(entry, "result", `${field}.result`);
    const evidence = parseEvidence(entry.evidence, `${field}.evidence`);
    requireEvidenceOnFail(result, evidence, `${field}.evidence`);
    return { url_path: urlPath, width: entry.width, state, result, evidence };
  });
};

const parseFinding = (entry: unknown, index: number): ReviewFinding => {
  const field = `findings[${index}]`;
  if (!isRecord(entry))
    throw new ReviewRecordHalt("SITE_REVIEW_INVALID", field, "expected object");
  const kind = entry.kind;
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
  if (kind === "design") {
    return {
      kind: "design",
      url_path: requireString(entry, "url_path", `${field}.url_path`),
      failure: requireString(entry, "failure", `${field}.failure`),
    };
  }
  throw new ReviewRecordHalt(
    "SITE_REVIEW_INVALID",
    `${field}.kind`,
    `unknown kind ${JSON.stringify(kind)}`,
  );
};

// ---------------------------------------------------------------------------
// photo-verdict-carry: one key per photo over every input its verdict judged,
// and the carry file prep writes from the prior review. A verdict whose key
// still matches is carried, never re-judged.
// ---------------------------------------------------------------------------

export interface PhotoKeyInputs {
  asset_href: string;
  url_path: string;
  page_kind: string;
  placement: string;
  target: string;
  page_source_sha256: string;
  home_display_sha256: string | null;
  rule_text_sha256: string;
  rule_version: string;
}

function keyInputInvalid(field: string, detail: string): never {
  throw new ReviewRecordHalt("PHOTO_KEY_INPUT_INVALID", field, detail);
}

interface SitemapRow {
  url_path: string;
  page_kind: string;
  slug?: string;
}

const sitemapRows = (sitemapPath: string): SitemapRow[] => {
  if (!existsSync(sitemapPath)) keyInputInvalid(sitemapPath, "sitemap missing");
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(sitemapPath, "utf8"));
  } catch (error) {
    keyInputInvalid(sitemapPath, `sitemap does not parse: ${(error as Error).message}`);
  }
  if (!isRecord(value) || !Array.isArray(value.pages)) {
    keyInputInvalid(sitemapPath, "sitemap has no pages array");
  }
  return value.pages as SitemapRow[];
};

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;

// The 04-content/pages/*.md file whose frontmatter url_path names the page:
// site-dist collectSources' match rule, read here without its full inputs.
const pageSourceFile = (siteRoot: string, urlPath: string): string => {
  const pagesDir = path.join(siteRoot, "04-content", "pages");
  const files = existsSync(pagesDir)
    ? readdirSync(pagesDir).filter((name) => name.endsWith(".md")).sort()
    : [];
  const matches = files
    .map((name) => path.join(pagesDir, name))
    .filter((file) => {
      const match = readFileSync(file, "utf8").match(FRONTMATTER_RE);
      if (match === null) keyInputInvalid(file, "page file has no frontmatter block");
      let frontmatter: unknown;
      try {
        frontmatter = loadYaml(match[1] as string);
      } catch (error) {
        keyInputInvalid(file, `frontmatter does not parse: ${(error as Error).message}`);
      }
      return isRecord(frontmatter) && frontmatter.url_path === urlPath;
    });
  if (matches.length === 0) {
    keyInputInvalid(pagesDir, `no page file has frontmatter url_path ${urlPath}`);
  }
  if (matches.length > 1) {
    keyInputInvalid(matches.join(", "), `page files share frontmatter url_path ${urlPath}`);
  }
  return matches[0] as string;
};

export function photoKeyInputs(
  siteRoot: string,
  siteId: string,
  entryIndex: number,
  rule: PhotoRuleIdentity = PHOTO_RULE_IDENTITY,
): PhotoKeyInputs {
  const photosPath = path.join(siteRoot, "06-images", "photos.json");
  const entry = loadPhotosFile(siteRoot, siteId).entries[entryIndex];
  if (entry === undefined) {
    keyInputInvalid(`${photosPath} entries[${entryIndex}]`, "no such photos.json entry");
  }
  const sitemapPath = path.join(siteRoot, "03-ia", "sitemap.json");
  const row = sitemapRows(sitemapPath).find((page) => page.slug === entry.page);
  if (row === undefined) {
    keyInputInvalid(sitemapPath, `no sitemap row has slug ${entry.page} (photos.json entries[${entryIndex}])`);
  }
  const assetPath = path.join(siteRoot, "06-images", "pages", entry.page, entry.file);
  if (!existsSync(assetPath)) keyInputInvalid(assetPath, "photo source file missing");
  const homeDisplayPath = path.join(siteRoot, "04-content", "home-display.json");
  return {
    asset_href: hashedAssetHref(
      entry.page,
      readFileSync(assetPath),
      path.extname(entry.file).slice(1).toLowerCase(),
    ),
    url_path: row.url_path,
    page_kind: row.page_kind,
    placement: entry.placement,
    target: entry.target,
    page_source_sha256: sha256(readFileSync(pageSourceFile(siteRoot, row.url_path))),
    home_display_sha256:
      row.url_path === "/" && existsSync(homeDisplayPath)
        ? sha256(readFileSync(homeDisplayPath))
        : null,
    rule_text_sha256: sha256(rule.text),
    rule_version: rule.version,
  };
}

export function photoInputKey(
  siteRoot: string,
  siteId: string,
  entryIndex: number,
  rule: PhotoRuleIdentity = PHOTO_RULE_IDENTITY,
): string {
  return sha256(stableJsonForHash({ ...photoKeyInputs(siteRoot, siteId, entryIndex, rule) }));
}

export interface PhotoCarry {
  _schema_version: "1.0.0";
  site_id: string;
  carried: PhotoVerdict[]; // each with its stored input_key, entry_index rebound
  judge: number[]; // ascending entry indexes the reviewer judges
  no_carry_reason: string | null; // set when the whole prior review carries nothing
}

const photoItemSchema = siteReviewSchema.properties.photos.items;
const PHOTO_CARRY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["_schema_version", "site_id", "carried", "judge", "no_carry_reason"],
  properties: {
    _schema_version: { const: "1.0.0" },
    site_id: { type: "string", minLength: 1 },
    carried: {
      type: "array",
      items: { ...photoItemSchema, required: [...photoItemSchema.required, "input_key"] },
    },
    judge: { type: "array", items: { type: "integer", minimum: 0 } },
    no_carry_reason: { type: ["string", "null"], minLength: 1 },
  },
};
const validatePhotoCarry = new Ajv2020({ allErrors: true, strict: false }).compile<PhotoCarry>(PHOTO_CARRY_SCHEMA);

export function photoCarryPath(siteRoot: string): string {
  return path.join(siteRoot, "08-review", "photo-carry.json");
}

// Reads the prior site-review.json as it stands: prep calls this on a fresh
// request before any reviewer writes the new review.
export function buildPhotoCarry(siteRoot: string, siteId: string): PhotoCarry {
  const entryIndexes = loadPhotosFile(siteRoot, siteId).entries.map((_entry, index) => index);
  const nothing = (reason: string): PhotoCarry => ({
    _schema_version: "1.0.0",
    site_id: siteId,
    carried: [],
    judge: entryIndexes,
    no_carry_reason: reason,
  });
  const priorPath = siteReviewPath(siteRoot);
  if (!existsSync(priorPath)) return nothing(`no prior review at ${priorPath}`);
  let prior: SiteReview;
  try {
    prior = parseSiteReviewValue(JSON.parse(readFileSync(priorPath, "utf8")));
  } catch (error) {
    if (!(error instanceof SyntaxError) && !(error instanceof ReviewRecordHalt)) throw error;
    return nothing(`prior review does not parse: ${error.message}`);
  }
  const verdicts = prior.photos ?? [];
  if (prior.photos === undefined || verdicts.some((verdict) => verdict.input_key === undefined)) {
    return nothing("prior verdicts lack input_key");
  }
  const carried: PhotoVerdict[] = [];
  const judge: number[] = [];
  for (const index of entryIndexes) {
    const key = photoInputKey(siteRoot, siteId, index);
    const matches = verdicts.filter((verdict) => verdict.input_key === key);
    if (matches.length === 0 || new Set(matches.map((verdict) => verdict.result)).size > 1) {
      judge.push(index);
    } else {
      carried.push({ ...(matches[0] as PhotoVerdict), entry_index: index });
    }
  }
  return { _schema_version: "1.0.0", site_id: siteId, carried, judge, no_carry_reason: null };
}

export async function writePhotoCarry(siteRoot: string, carry: PhotoCarry): Promise<void> {
  await writeJsonAtomic(photoCarryPath(siteRoot), carry, PHOTO_CARRY_SCHEMA);
}

export function parsePhotoCarry(siteRoot: string): PhotoCarry {
  const carryPath = photoCarryPath(siteRoot);
  if (!existsSync(carryPath)) {
    throw new ReviewRecordHalt("PHOTO_CARRY_INVALID", carryPath, "carry file missing");
  }
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(carryPath, "utf8"));
  } catch (error) {
    throw new ReviewRecordHalt("PHOTO_CARRY_INVALID", carryPath, `does not parse: ${(error as Error).message}`);
  }
  if (!validatePhotoCarry(value)) {
    throw new ReviewRecordHalt(
      "PHOTO_CARRY_INVALID",
      carryPath,
      (validatePhotoCarry.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message}`).join(", "),
    );
  }
  return value;
}

// The single writer of site-review.json. With photos.json entries, carried
// verdicts replace any reviewer verdict for their entry and judged verdicts
// get the current key. The result fails when authored fail, any P1 entry
// fails or any final verdict fails, so a carried fail is never erased. A
// photo finding means a photo visibly broken on its page, so the page must
// hold a failing P1 entry.
export async function writeSiteReview(
  siteRoot: string,
  review: SiteReview,
): Promise<void> {
  const siteId = review.site_id;
  const hasEntries = loadPhotosFile(siteRoot, siteId).entries.length > 0;
  let photos = review.photos;
  if (hasEntries) {
    const carry = parsePhotoCarry(siteRoot);
    const carriedIndexes = new Set(carry.carried.map((verdict) => verdict.entry_index));
    photos = [
      ...carry.carried,
      ...(review.photos ?? [])
        .filter((verdict) => !carriedIndexes.has(verdict.entry_index))
        .map((verdict) => ({
          ...verdict,
          input_key: photoInputKey(siteRoot, siteId, verdict.entry_index),
        })),
    ].sort((a, b) => a.entry_index - b.entry_index);
  }
  review.findings.forEach((finding, index) => {
    if (finding.kind !== "photo") return;
    const urlPath = photoKeyInputs(siteRoot, siteId, finding.entry_index).url_path;
    if (!review.p1.some((entry) => entry.url_path === urlPath && entry.result === "fail")) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `findings[${index}]`,
        `photo finding for entry=${finding.entry_index} on ${urlPath}, whose P1 entries all pass: a photo finding is only for a photo visibly broken on the page; record a relevance failure in the entry's fail verdict`,
      );
    }
  });
  const failed =
    review.result === "fail" ||
    review.p1.some((entry) => entry.result === "fail") ||
    (photos ?? []).some((verdict) => verdict.result === "fail");
  const final: SiteReview = {
    ...review,
    result: failed ? "fail" : "pass",
    ...(photos === undefined ? {} : { photos }),
  };
  await writeJsonAtomic(siteReviewPath(siteRoot), final, siteReviewSchema);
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
  const parsedFindings = findings.map((entry, index) =>
    parseFinding(entry, index),
  );
  const photos = parsePhotoVerdicts(value.photos);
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
    result: requireResult(value, "result", "result"),
    findings: parsedFindings,
    ...(photos === undefined ? {} : { photos }),
  };
}

// Absent photos means a pre-verdict record. The field stays absent on the
// parsed review (never an empty array) so writers cannot tell "no photos
// judged" from "judged none".
const parsePhotoVerdicts = (value: unknown): PhotoVerdict[] | undefined => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value))
    throw new ReviewRecordHalt(
      "SITE_REVIEW_INVALID",
      "photos",
      "expected array",
    );
  return value.map((entry, index): PhotoVerdict => {
    const field = `photos[${index}]`;
    if (!isRecord(entry))
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        field,
        "expected object",
      );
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
    const urlPath = requireString(entry, "url_path", `${field}.url_path`);
    const assetHref = entry.asset_href;
    if (typeof assetHref !== "string" || !assetHref.startsWith("/")) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.asset_href`,
        assetHref === undefined
          ? "missing"
          : `expected /-rooted asset href, got ${JSON.stringify(assetHref)}`,
      );
    }
    const ruleVersion = requireString(
      entry,
      "rule_version",
      `${field}.rule_version`,
    );
    const result = requireResult(entry, "result", `${field}.result`);
    const shows = entry.shows;
    if (typeof shows !== "string" || shows === "") {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.shows`,
        shows === undefined ? "missing" : "expected non-empty string",
      );
    }
    const inputKey = entry.input_key;
    if (inputKey !== undefined && !isSha256(inputKey)) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.input_key`,
        `expected sha256 hex, got ${JSON.stringify(inputKey)}`,
      );
    }
    const failure = entry.failure;
    if (failure !== undefined && (typeof failure !== "string" || failure === "")) {
      throw new ReviewRecordHalt(
        "SITE_REVIEW_INVALID",
        `${field}.failure`,
        "expected non-empty string",
      );
    }
    return {
      entry_index: entryIndex,
      url_path: urlPath,
      asset_href: assetHref,
      rule_version: ruleVersion,
      result,
      shows,
      ...(inputKey === undefined ? {} : { input_key: inputKey }),
      ...(failure === undefined ? {} : { failure }),
    };
  });
};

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

export const treeHashOrEmpty = async (dirPath: string, exclusions: string[] = []): Promise<string> =>
  existsSync(dirPath)
    ? treeHash(dirPath, exclusions)
    : createHash("sha256").update("").digest("hex");

// Lenient read of the package hash the capture was bound to. An unreadable or
// malformed capture manifest returns undefined, which can never equal the
// live package hash, so drift reads stale without a special case.
const captureManifestPackageHash = (text: string): string | undefined => {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!isRecord(value) || typeof value.site_package_hash !== "string") {
    return undefined;
  }
  return value.site_package_hash;
};

export async function reviewFreshness(
  siteRoot: string,
  result: ReviewResult | null,
): Promise<ReviewFreshness> {
  if (result === null) return "missing";
  const reviewFile = siteReviewPath(siteRoot);
  if (!existsSync(reviewFile)) return "missing";
  const [buildRecordHash, distTreeHash, captureManifestHash, manifestText] =
    await Promise.all([
      hashFileBytes(buildRecordPath(siteRoot)),
      treeHashOrEmpty(path.join(siteRoot, "07-build", "dist")),
      hashFileBytes(captureManifestPath(siteRoot)),
      readFile(captureManifestPath(siteRoot), "utf8").catch(() => ""),
    ]);
  const own = freshnessFromHashes(result, {
    buildRecordHash,
    distTreeHash,
    captureManifestHash,
  });
  if (own !== "fresh") return own;
  if (
    hasSitePackage(siteRoot) &&
    captureManifestPackageHash(manifestText) !== (await sitePackageHash(siteRoot))
  ) {
    return "stale";
  }
  return "fresh";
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
  const manifestPath = captureManifestPath(siteRoot);
  const own = freshnessFromHashes(result, {
    buildRecordHash: hashFileBytesSync(buildRecordPath(siteRoot)),
    distTreeHash: treeHashOrEmptySync(path.join(siteRoot, "07-build", "dist")),
    captureManifestHash: hashFileBytesSync(manifestPath),
  });
  if (own !== "fresh") return own;
  if (
    hasSitePackage(siteRoot) &&
    captureManifestPackageHash(
      existsSync(manifestPath) ? readFileSync(manifestPath, "utf8") : "",
    ) !== sitePackageHashSync(siteRoot)
  ) {
    return "stale";
  }
  return "fresh";
}

// ---------------------------------------------------------------------------
// network-variety-review (plan D5/D6): the shared variety findings schema and
// its boundary parser. The rendered-satellite-variety subroutine writes
// 08-review/variety-findings.json; verify parses it back through
// parseVarietyFindings and turns same_design pairs into design-review
// requests (DesignReviewRequest, plan D8).
// ---------------------------------------------------------------------------

export const VARIETY_FINDINGS_SCHEMA_VERSION = "1.2.0";
export const VARIETY_FINDINGS_FILENAME = "variety-findings.json";
export const VARIETY_SPEC_FILENAME = "variety-spec.json";
export const VARIETY_CARRY_FILENAME = "variety-carry.json";

export const varietyFindingsPath = (networkRoot: string): string =>
  path.join(networkRoot, "08-review", VARIETY_FINDINGS_FILENAME);

// The judged unit is a kind/state pair: a default-state entry judges one
// shared page kind and names it; the two chrome states judge the shell and
// carry no kind (all-kind-design-review, plan D2).
export type VarietyPair = {
  sites: [string, string];
  same_design: boolean;
  reasons: Record<string, string>;
} & (
  | { state: "default"; page_kind: PageKind }
  | { state: "desktop-chrome" | "phone-menu-open" }
);

export interface HomepagePhotoSite {
  site: string;
  photos: string[];
}

export interface HomepagePhotoGroup {
  sites: string[];
  subject: string;
}

export type HomepagePhotos = {
  sites: HomepagePhotoSite[];
  reason: string;
} & (
  | { call: "converged"; groups: [HomepagePhotoGroup, ...HomepagePhotoGroup[]] }
  | { call: "not_converged"; groups: [] }
);

export interface VarietyFindings {
  _schema_version: "1.2.0";
  review_session_id: string;
  sites: string[];
  capture_manifest_hashes: Record<string, string>;
  pairs: VarietyPair[];
  homepage_photos: HomepagePhotos;
  design_keys?: Record<string, VarietyDesignKey>;
}

// variety-pair-carry: the design identity a packaged site's variety verdicts
// were judged on — the parts the design keys 1a on, each computed at capture
// time. A verdict carries across review rounds only while both its sites'
// keys are unchanged. renderer_version is the build record's (the renderer
// the dist was built with); photo_layout hashes each photos.json entry's
// page, placement and target in file order, never file bytes or alt.
export interface VarietyDesignKey {
  site_package_hash: string;
  chrome_sha256: string;
  renderer_version: string;
  photo_layout_sha256: string;
}

// The lattice position a verdict occupies: a site pair at one state, with
// its page kind for default states. Positions key both the carry file's
// judge list and the merge lookup.
export type VarietyLatticePosition = {
  sites: [string, string];
} & (
  | { state: "default"; page_kind: string }
  | { state: "desktop-chrome" | "phone-menu-open" }
);

// Positions compare site-order-insensitively: a prior round's verdict naming
// the same unordered pair at the same state and kind is the same position.
export const varietyPositionKey = (
  sites: [string, string],
  state: string,
  pageKind: string,
): string => JSON.stringify([[...sites].sort(), state, pageKind]);

export interface DesignReviewRequest {
  reasons: string[];
  pairs: [string, string][];
  source: "network-variety";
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

const nonBlank = (value: unknown): value is string =>
  typeof value === "string" && value.trim() !== "";

function parseHomepagePhotos(raw: unknown, siteSet: ReadonlySet<string>): HomepagePhotos {
  const field = "homepage_photos";
  if (!isRecord(raw)) varietyInvalid(field, raw === undefined ? "missing" : "expected object");
  if (!Array.isArray(raw.sites)) varietyInvalid(`${field}.sites`, "expected array");
  const sites = raw.sites.map((entry: unknown, index: number): HomepagePhotoSite => {
    if (!isRecord(entry) || typeof entry.site !== "string" || !siteSet.has(entry.site)) {
      varietyInvalid(`${field}.sites[${index}].site`, "expected a site listed in sites");
    }
    if (!Array.isArray(entry.photos) || !entry.photos.every(nonBlank)) {
      varietyInvalid(`${field}.sites[${index}].photos`, "expected non-blank photo descriptions");
    }
    return { site: entry.site, photos: entry.photos as string[] };
  });
  const listed = new Set(sites.map((entry) => entry.site));
  if (listed.size !== sites.length || listed.size !== siteSet.size) {
    varietyInvalid(`${field}.sites`, "expected one entry per listed site");
  }
  if (!nonBlank(raw.reason)) varietyInvalid(`${field}.reason`, "expected non-blank reason");
  if (!Array.isArray(raw.groups)) varietyInvalid(`${field}.groups`, "expected array");
  const groups = raw.groups.map((entry: unknown, index: number): HomepagePhotoGroup => {
    const at = `${field}.groups[${index}]`;
    if (!isRecord(entry) || !Array.isArray(entry.sites)) varietyInvalid(`${at}.sites`, "expected array");
    const members = entry.sites as unknown[];
    if (members.length < 2 || new Set(members).size !== members.length) {
      varietyInvalid(`${at}.sites`, "expected two or more distinct sites");
    }
    for (const member of members) {
      if (typeof member !== "string" || !siteSet.has(member)) {
        varietyInvalid(`${at}.sites`, `${JSON.stringify(member)} not listed in sites`);
      }
    }
    if (!nonBlank(entry.subject)) varietyInvalid(`${at}.subject`, "expected non-blank subject");
    return { sites: members as string[], subject: entry.subject };
  });
  if (raw.call === "converged") {
    if (groups.length === 0) varietyInvalid(`${field}.groups`, "a converged call names at least one group");
    return { sites, reason: raw.reason, call: "converged", groups: groups as [HomepagePhotoGroup, ...HomepagePhotoGroup[]] };
  }
  if (raw.call === "not_converged") {
    if (groups.length > 0) varietyInvalid(`${field}.groups`, "a not_converged call names no group");
    return { sites, reason: raw.reason, call: "not_converged", groups: [] };
  }
  varietyInvalid(`${field}.call`, `expected converged|not_converged, got ${JSON.stringify(raw.call)}`);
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
  // The written hashes bind the judgments to the capture they were made on.
  // Every listed site owes one; an omission is not a stale binding to
  // compare, it is a missing one, and the refusal names the field so the
  // worker can correct its record instead of crashing downstream.
  for (const site of sites) {
    if (!(site in captureManifestHashes)) {
      varietyInvalid(
        `capture_manifest_hashes.${site}`,
        "missing: every listed site owes its capture manifest hash",
      );
    }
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
      const state = entry.state;
      if (
        state !== "default" &&
        state !== "desktop-chrome" &&
        state !== "phone-menu-open"
      ) {
        varietyInvalid(
          `${field}.state`,
          `expected default|desktop-chrome|phone-menu-open, got ${JSON.stringify(state)}`,
        );
      }
      const pageKind = entry.page_kind;
      if (state === "default") {
        if (
          typeof pageKind !== "string" ||
          !(PAGE_KINDS as readonly string[]).includes(pageKind)
        ) {
          varietyInvalid(
            `${field}.page_kind`,
            pageKind === undefined
              ? "missing"
              : `unknown kind ${JSON.stringify(pageKind)}`,
          );
        }
      } else if (pageKind !== undefined) {
        varietyInvalid(
          `${field}.page_kind`,
          "page_kind is a default-state field only",
        );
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
      const shared = {
        sites: [first, second] as [string, string],
        same_design: entry.same_design,
        reasons,
      };
      return state === "default"
        ? { ...shared, state, page_kind: pageKind as PageKind }
        : { ...shared, state };
    },
  );
  const designKeys = parseDesignKeys(raw.design_keys, siteSet);
  return {
    _schema_version: VARIETY_FINDINGS_SCHEMA_VERSION,
    review_session_id: reviewSessionId,
    sites,
    capture_manifest_hashes: captureManifestHashes,
    pairs,
    homepage_photos: parseHomepagePhotos(raw.homepage_photos, siteSet),
    ...(designKeys === undefined ? {} : { design_keys: designKeys }),
  };
}

// variety-pair-carry: design keys are optional — the worker-written input
// never carries them (the writer stamps them from the carry file). Keys name
// only listed sites and each value carries the four parts the design keys 1a
// on; a malformed key invalidates the findings it rides on.
const parseDesignKeys = (
  raw: unknown,
  siteSet: ReadonlySet<string>,
): Record<string, VarietyDesignKey> | undefined => {
  if (raw === undefined) return undefined;
  if (!isRecord(raw)) varietyInvalid("design_keys", "expected object");
  const keys: Record<string, VarietyDesignKey> = {};
  for (const [siteId, entry] of Object.entries(raw)) {
    if (!siteSet.has(siteId)) {
      varietyInvalid(`design_keys.${siteId}`, "site not listed in sites");
    }
    if (!isRecord(entry)) {
      varietyInvalid(`design_keys.${siteId}`, "expected object");
    }
    const key = entry as Record<string, unknown>;
    if (!isSha256(key.site_package_hash)) {
      varietyInvalid(`design_keys.${siteId}.site_package_hash`, "expected sha256 hex");
    }
    if (!isSha256(key.chrome_sha256)) {
      varietyInvalid(`design_keys.${siteId}.chrome_sha256`, "expected sha256 hex");
    }
    if (typeof key.renderer_version !== "string" || key.renderer_version === "") {
      varietyInvalid(`design_keys.${siteId}.renderer_version`, "expected non-empty string");
    }
    if (!isSha256(key.photo_layout_sha256)) {
      varietyInvalid(`design_keys.${siteId}.photo_layout_sha256`, "expected sha256 hex");
    }
    keys[siteId] = {
      site_package_hash: key.site_package_hash,
      chrome_sha256: key.chrome_sha256,
      renderer_version: key.renderer_version,
      photo_layout_sha256: key.photo_layout_sha256,
    };
  }
  return keys;
};

// variety-pair-carry: one lattice computation shared by prep's carry file,
// verify's coverage check and the merge ordering. For each unordered site
// pair in the given order: every shared kind at state default in the first
// site's sitemap order, then desktop-chrome and phone-menu-open. not_found
// is renderer-owned, never judged.
export function varietyLatticePositions(
  siteIds: readonly string[],
  kindsBySite: ReadonlyMap<string, readonly string[]>,
): VarietyLatticePosition[] {
  const positions: VarietyLatticePosition[] = [];
  for (let i = 0; i < siteIds.length; i++) {
    for (let j = i + 1; j < siteIds.length; j++) {
      const sites: [string, string] = [siteIds[i], siteIds[j]];
      const rightKinds = new Set(kindsBySite.get(sites[1]) ?? []);
      const shared = (kindsBySite.get(sites[0]) ?? []).filter(
        (kind) => kind !== "not_found" && rightKinds.has(kind),
      );
      for (const kind of shared) {
        positions.push({ sites, state: "default", page_kind: kind });
      }
      positions.push({ sites, state: "desktop-chrome" });
      positions.push({ sites, state: "phone-menu-open" });
    }
  }
  return positions;
}

const latticePositionKey = (position: VarietyLatticePosition): string =>
  varietyPositionKey(
    position.sites,
    position.state,
    position.state === "default" ? position.page_kind : "",
  );

const pairPositionKey = (pair: VarietyPair): string =>
  varietyPositionKey(pair.sites, pair.state, pair.state === "default" ? pair.page_kind : "");

// Coverage is the exact kind/state matrix: for each unordered site pair the
// shared sitemap page kinds (not_found is renderer-owned, never judged) at
// state default plus one desktop-chrome and one phone-menu-open entry. Extra
// pairs, duplicates and gaps all fail.
export function varietyCoverageComplete(
  findings: VarietyFindings,
  siteIds: readonly string[],
  kindsBySite: ReadonlyMap<string, ReadonlySet<string>>,
): boolean {
  const listed = new Set(findings.sites);
  if (
    listed.size !== findings.sites.length ||
    findings.sites.length !== siteIds.length ||
    !siteIds.every((site) => listed.has(site))
  ) {
    return false;
  }
  const judged = new Set(findings.pairs.map((pair) => pairPositionKey(pair)));
  if (judged.size !== findings.pairs.length) return false;
  const expected = varietyLatticePositions(
    siteIds,
    new Map([...kindsBySite].map(([site, kinds]) => [site, [...kinds]] as [string, string[]])),
  ).map((position) => latticePositionKey(position));
  return (
    expected.length === judged.size &&
    expected.every((entry) => judged.has(entry))
  );
}

const sortedRecord = <T>(value: Record<string, T>): Record<string, T> =>
  Object.fromEntries(
    Object.entries(value).sort(([left], [right]) => left.localeCompare(right)),
  );

// ---------------------------------------------------------------------------
// variety-pair-carry: the carry file prep writes and writeVarietyFindings
// merges against. Positions in `judge` are lattice positions (no verdict
// payload); entries in `carried` are the prior round's verdicts verbatim.
// `design_keys` holds every packaged site's key as prep computed it at
// capture time, which is what the next round's findings record.
// ---------------------------------------------------------------------------

export interface VarietyCarry {
  _schema_version: "1.0.0";
  carried: VarietyPair[];
  judge: VarietyLatticePosition[];
  design_keys: Record<string, VarietyDesignKey>;
}

export const varietyCarryPath = (networkRoot: string): string =>
  path.join(networkRoot, "08-review", VARIETY_CARRY_FILENAME);

const LATTICE_POSITION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["sites", "state"],
  properties: {
    sites: {
      type: "array",
      minItems: 2,
      maxItems: 2,
      items: { type: "string", minLength: 1 },
    },
    state: { enum: ["default", "desktop-chrome", "phone-menu-open"] },
    page_kind: { type: "string", minLength: 1 },
  },
  oneOf: [
    {
      properties: {
        state: { const: "default" },
        page_kind: { type: "string", minLength: 1 },
      },
      required: ["page_kind"],
    },
    {
      properties: {
        state: { enum: ["desktop-chrome", "phone-menu-open"] },
        page_kind: false,
      },
    },
  ],
};

const DESIGN_KEY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["site_package_hash", "chrome_sha256", "renderer_version", "photo_layout_sha256"],
  properties: {
    site_package_hash: { type: "string", pattern: "^[0-9a-f]{64}$" },
    chrome_sha256: { type: "string", pattern: "^[0-9a-f]{64}$" },
    renderer_version: { type: "string", minLength: 1 },
    photo_layout_sha256: { type: "string", pattern: "^[0-9a-f]{64}$" },
  },
};

const VARIETY_CARRY_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["_schema_version", "carried", "judge", "design_keys"],
  properties: {
    _schema_version: { const: "1.0.0" },
    carried: { type: "array", items: varietyFindingsSchema.properties.pairs.items },
    judge: { type: "array", items: LATTICE_POSITION_SCHEMA },
    design_keys: { type: "object", additionalProperties: DESIGN_KEY_SCHEMA },
  },
};

const validateVarietyCarry = new Ajv2020({ allErrors: true, strict: false }).compile<VarietyCarry>(VARIETY_CARRY_SCHEMA);

export async function writeVarietyCarry(networkRoot: string, carry: VarietyCarry): Promise<void> {
  await writeJsonAtomic(varietyCarryPath(networkRoot), carry, VARIETY_CARRY_SCHEMA);
}

// A missing carry file parses to null (the writer merges nothing, matching
// the fixture flows that never ran prep); a corrupt one refuses like the
// photo carry does — the single writer's input contract is the parse.
export function parseVarietyCarry(networkRoot: string): VarietyCarry | null {
  const carryFilePath = varietyCarryPath(networkRoot);
  if (!existsSync(carryFilePath)) return null;
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(carryFilePath, "utf8"));
  } catch (error) {
    throw new ReviewRecordHalt("VARIETY_CARRY_INVALID", carryFilePath, `does not parse: ${(error as Error).message}`);
  }
  if (!validateVarietyCarry(value)) {
    throw new ReviewRecordHalt(
      "VARIETY_CARRY_INVALID",
      carryFilePath,
      (validateVarietyCarry.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message}`).join(", "),
    );
  }
  return value;
}

export const designKeysEqual = (
  left: VarietyDesignKey,
  right: VarietyDesignKey,
): boolean =>
  left.site_package_hash === right.site_package_hash &&
  left.chrome_sha256 === right.chrome_sha256 &&
  left.renderer_version === right.renderer_version &&
  left.photo_layout_sha256 === right.photo_layout_sha256;

// The design key of a packaged site, read from the same live inputs the
// capture binds: the package hash, the chrome.json bytes, the build record's
// renderer version, and the photo placement layout (each photos.json entry's
// page, placement and target in file order — never file bytes or alt).
// Unpackaged sites have no design key, and neither does a packaged site
// without a build record yet (a network mid-build): with no renderer version
// to key on, its pairs are always judged. A present but corrupt build record
// still throws — that is a defect, not a state.
export async function designKeyFor(
  siteRoot: string,
  siteId: string,
): Promise<VarietyDesignKey | null> {
  if (!hasSitePackage(siteRoot) || !existsSync(buildRecordPath(siteRoot))) return null;
  const [packageHash, chromeSha256, record] = await Promise.all([
    sitePackageHash(siteRoot),
    hashFileBytes(path.join(siteRoot, "04-content", "chrome.json")),
    parseBuildRecord(siteRoot),
  ]);
  const layout = loadPhotosFile(siteRoot, siteId).entries.map((entry) => ({
    page: entry.page,
    placement: entry.placement,
    target: entry.target,
  }));
  return {
    site_package_hash: packageHash,
    chrome_sha256: chromeSha256,
    renderer_version: record.renderer_version,
    photo_layout_sha256: sha256(stableJsonForHash(layout)),
  };
}

// variety-pair-carry: merge the worker-written verdicts with the carried
// ones. A carried position takes the prior verdict verbatim — a verdict the
// judge wrote for it is replaced (criterion 1) — positions outside both stay
// absent for the gate's coverage check to catch. The emit order is the
// carry file's lattice order (carried then judge, the order prep computed),
// which is deterministic across writers; homepage_photos is never carried
// and passes through verbatim.
const mergeCarriedPairs = (
  carry: VarietyCarry,
  pairs: VarietyPair[],
): VarietyPair[] => {
  const carriedByPosition = new Map(carry.carried.map((pair) => [pairPositionKey(pair), pair]));
  const writtenByPosition = new Map(pairs.map((pair) => [pairPositionKey(pair), pair]));
  const latticeOrder = [...carry.carried, ...carry.judge].map((position) => latticePositionKey(position));
  const merged: VarietyPair[] = [];
  const emitted = new Set<string>();
  for (const positionKey of latticeOrder) {
    const pair = carriedByPosition.get(positionKey) ?? writtenByPosition.get(positionKey);
    if (pair === undefined) continue;
    merged.push(pair);
    emitted.add(positionKey);
  }
  for (const pair of pairs) {
    if (!emitted.has(pairPositionKey(pair))) merged.push(pair);
  }
  return merged;
};

export async function writeVarietyFindings(
  networkRoot: string,
  findings: VarietyFindings,
): Promise<void> {
  // Check site coverage and group consistency before replacing the canonical file.
  parseVarietyFindings(findings);
  const carry = parseVarietyCarry(networkRoot);
  // Capture hashes are always stamped from the current manifests: carried
  // verdicts were judged on an older capture, and the file must read fresh
  // against the captures this round's evidence lives on
  // (VARIETY_FINDINGS_STALE). The stamp certifies, it never rescues: the
  // worker hashes the manifests before judging, so a written hash that
  // contradicts the live manifest means the judgments were made on a capture
  // that no longer exists — a peer recaptured since. That write refuses
  // rather than certify the stale payload; a missing live manifest (fixture
  // roots without capture) contradicts nothing and verify rejects it later
  // by its own freshness rule.
  const captureManifestHashes: Record<string, string> = {};
  for (const site of findings.sites) {
    const manifestPath = path.join(networkRoot, site, "08-review", "capture", "manifest.json");
    captureManifestHashes[site] = await hashFileBytes(manifestPath);
    const writtenHash = findings.capture_manifest_hashes[site];
    if (existsSync(manifestPath) && writtenHash !== captureManifestHashes[site]) {
      throw new ReviewRecordHalt(
        "VARIETY_WRITE_STALE",
        manifestPath,
        `site=${site}: the written capture hash ${writtenHash.slice(0, 12)} contradicts the live manifest hash ${captureManifestHashes[site].slice(0, 12)}; the judgments were made on a capture that moved — re-read the current captures and resubmit`,
      );
    }
  }
  // Two verdicts for one judged position — the pair listed in reverse order
  // included — must not collapse last-wins: output order would decide a
  // same_design routing. A carried position is exempt because the merge
  // replaces every worker entry there with the carried verdict (criterion 1).
  const carriedPositions = new Set((carry?.carried ?? []).map((pair) => pairPositionKey(pair)));
  const seen = new Map<string, VarietyPair>();
  for (const pair of findings.pairs) {
    const positionKey = pairPositionKey(pair);
    if (carriedPositions.has(positionKey)) continue;
    if (seen.has(positionKey)) {
      throw new ReviewRecordHalt(
        "VARIETY_WRITE_DUPLICATE",
        varietyFindingsPath(networkRoot),
        `duplicate verdicts for position ${positionKey}: ${[...pair.sites].sort().join("+")} ${pair.state}${pair.state === "default" ? " " + pair.page_kind : ""} appears twice in the worker input`,
      );
    }
    seen.set(positionKey, pair);
  }
  const mergedPairs = carry === null
    ? findings.pairs
    : mergeCarriedPairs(carry, findings.pairs);
  const designKeys: Record<string, VarietyDesignKey> = carry === null
    ? findings.design_keys ?? {}
    : Object.fromEntries(
        Object.entries(carry.design_keys).filter(([site]) => findings.sites.includes(site)),
      );
  // Canonical top-level key order is part of the record contract; the
  // literal is written sorted so the file stays stable across writers.
  await writeJsonAtomic(
    varietyFindingsPath(networkRoot),
    {
      _schema_version: findings._schema_version,
      capture_manifest_hashes: sortedRecord(captureManifestHashes),
      design_keys: sortedRecord(designKeys),
      homepage_photos: findings.homepage_photos,
      pairs: mergedPairs,
      review_session_id: findings.review_session_id,
      sites: findings.sites,
    },
    varietyFindingsSchema,
  );
}
