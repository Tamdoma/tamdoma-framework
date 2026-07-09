#!/usr/bin/env bun

// Deterministic scorer for the r0-diffusion-curve phase. Everything downstream of the
// recorded LLM artifacts (predicted-query set, classified corpus) runs here — the
// deterministic boundary contract in _shared/libraries/diffusion-curve-method/INDEX.md.
// The scorer is the only writer of the demotion stamp.

import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { basename, dirname, join } from "node:path";

export const SCORER_VERSION = "1.0.0";
export const HARD_CEILING_UNITS = 50_000;
export const TARGET_UNITS = 20_000;
export const ABSENT_SIGNAL_MARGIN = 0.05;
export const SNAPSHOT_STALENESS_DAYS = 365;

// Single owner of the anchor values is mapping-law.md; this table implements it.
export const TRIBE_ANCHORS = {
  "innovator": 0.1,
  "early-adopter": 0.3,
  "pragmatist": 0.55,
  "late-majority": 0.8,
} as const;

export type Tribe = keyof typeof TRIBE_ANCHORS;
export type PredictedSource = "analog-transfer" | "llm-jtbd";
export type CurveSubject = "mechanism" | "offer";

export type PredictedQuery = {
  keyword: string;
  source: PredictedSource;
  expected_volume: number;
};

export type ClassifiedRow = {
  keyword: string;
  volume: number;
  tribe: Tribe | "excluded";
  classification_basis: string;
};

export type SupplyObservation = {
  distinct_ranking_domains: number | null;
  advertiser_density: number | null;
  provider: string | null;
  observed_at: string;
};

export type CurveInput = {
  curve: CurveSubject;
  predicted_queries: PredictedQuery[];
  classified_corpus: ClassifiedRow[];
  measured_volume_on_predicted: number;
  supply: SupplyObservation;
};

export type RecordedArtifacts = {
  client_slug: string;
  market: string;
  language: string;
  scored_at: string;
  codebook_version: string;
  budget: { projected_units: number; actual_units: number };
  curves: CurveInput[];
};

export type SnapshotMarketSlice = {
  language: string;
  recorded_at: string;
  classified_corpus: ClassifiedRow[];
  supply_anchors: { distinct_ranking_domains: number; advertiser_density: number };
};

export type ReferenceCategory = {
  category: string;
  known_position: number;
  known_rank: number;
  markets: Record<string, SnapshotMarketSlice>;
};

export type CalibrationSnapshot = {
  snapshot_version: string;
  snapshot_status: "seed" | "promoted";
  codebook_version: string;
  reference_categories: ReferenceCategory[];
};

export type CurveScore = {
  curve: CurveSubject;
  dot: number;
  band: [number, number];
  tribe_volume_shares: Record<Tribe, number>;
  excluded_rows: number;
  signals: {
    coverage_ratio: number;
    coverage_placement: number;
    saturation_placement: number | null;
    advertiser_density_absent: boolean;
  };
  band_widenings: string[];
};

export type CalibrationVerdict =
  | { verdict: "pass" | "fail"; scored_order: string[]; expected_order: string[] }
  | { verdict: "not-run"; reason: string };

export type ScorerOutcome =
  | { state: "calibrated-pass"; provenance: "modeled (semantic-mix)" }
  | { state: "calibrated-fail"; provenance: "analyst/directional"; demotion_reason: string }
  | { state: "demoted"; provenance: "analyst/directional"; demotion_reason: string };

export type VerificationBundle = {
  bundle_version: "1.0.0";
  scorer_version: string;
  client_slug: string;
  market: string;
  language: string;
  codebook_version: string;
  reference_set: {
    snapshot_version: string | null;
    snapshot_status: "seed" | "promoted" | null;
    staleness_warnings: string[];
  };
  curves: CurveScore[];
  calibration: CalibrationVerdict;
  budget: {
    projected_units: number;
    actual_units: number;
    hard_ceiling: number;
    target: number;
    over_target: boolean;
  };
  outcome: ScorerOutcome;
  reproducibility_hash: string;
  scorer_inputs: RecordedArtifacts;
};

export class ScorerHalt extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(`${code}: ${message}`);
    this.name = "ScorerHalt";
    this.code = code;
  }
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const canonicalize = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(canonicalize)
    : value !== null && typeof value === "object"
      ? Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => [key, canonicalize(entry)]))
      : value;

export const reproducibilityHash = (artifacts: RecordedArtifacts, snapshotVersion: string | null): string =>
  createHash("sha256")
    .update(JSON.stringify(canonicalize({ artifacts, snapshot_version: snapshotVersion, scorer_version: SCORER_VERSION })))
    .digest("hex");

const includedRows = (corpus: ClassifiedRow[]): Array<ClassifiedRow & { tribe: Tribe }> =>
  corpus.filter((row): row is ClassifiedRow & { tribe: Tribe } => row.tribe !== "excluded");

const requireCompleteCurveSet = (curves: CurveInput[]): void => {
  const mechanismCount = curves.filter((curve) => curve.curve === "mechanism").length;
  const offerCount = curves.filter((curve) => curve.curve === "offer").length;
  if (curves.length !== 2 || mechanismCount !== 1 || offerCount !== 1) {
    throw new ScorerHalt(
      "CURVE_SUBJECT_CONTRACT",
      `expected exactly one mechanism curve and one offer curve; received mechanism=${mechanismCount}, offer=${offerCount}, total=${curves.length}`,
    );
  }
};

export const centerOfMass = (corpus: ClassifiedRow[]): { dot: number; spread: number } => {
  const rows = includedRows(corpus);
  const totalVolume = rows.reduce((sum, row) => sum + row.volume, 0);
  if (rows.length === 0 || totalVolume <= 0) {
    throw new ScorerHalt("EMPTY_CORPUS", "classified corpus has no included rows with positive volume");
  }
  const dot = rows.reduce((sum, row) => sum + TRIBE_ANCHORS[row.tribe] * row.volume, 0) / totalVolume;
  const variance = rows.reduce((sum, row) => sum + ((TRIBE_ANCHORS[row.tribe] - dot) ** 2) * row.volume, 0) / totalVolume;
  return { dot, spread: Math.sqrt(variance) };
};

const tribeVolumeShares = (corpus: ClassifiedRow[]): Record<Tribe, number> => {
  const rows = includedRows(corpus);
  const totalVolume = rows.reduce((sum, row) => sum + row.volume, 0);
  const share = (tribe: Tribe): number =>
    rows.filter((row) => row.tribe === tribe).reduce((sum, row) => sum + row.volume, 0) / totalVolume;
  return {
    "innovator": share("innovator"),
    "early-adopter": share("early-adopter"),
    "pragmatist": share("pragmatist"),
    "late-majority": share("late-majority"),
  };
};

// Coverage ratio maps linearly onto the anchored span of the adoption axis (mapping-law.md
// step 3): zero coverage reads as the innovator anchor, full coverage as the late-majority anchor.
export const coveragePlacement = (ratio: number): number =>
  TRIBE_ANCHORS.innovator + clamp01(ratio) * (TRIBE_ANCHORS["late-majority"] - TRIBE_ANCHORS.innovator);

// Saturation is read relative to the reference anchors per market (supply-signal.md):
// the client count is interpolated between the least and most saturated reference
// categories' recorded counts, mapped onto their known positions.
export const saturationPlacement = (
  supply: SupplyObservation,
  references: Array<{ known_position: number; slice: SnapshotMarketSlice }>,
): number | null => {
  if (supply.distinct_ranking_domains === null) return null;
  const ordered = [...references].sort((a, b) => a.known_position - b.known_position);
  const low = ordered[0];
  const high = ordered[ordered.length - 1];
  const interpolate = (value: number, lowAnchor: number, highAnchor: number): number =>
    highAnchor === lowAnchor
      ? low.known_position
      : low.known_position + clamp01((value - lowAnchor) / (highAnchor - lowAnchor)) * (high.known_position - low.known_position);
  const domainComponent = interpolate(
    supply.distinct_ranking_domains,
    low.slice.supply_anchors.distinct_ranking_domains,
    high.slice.supply_anchors.distinct_ranking_domains,
  );
  if (supply.advertiser_density === null) return domainComponent;
  const advertiserComponent = interpolate(
    supply.advertiser_density,
    low.slice.supply_anchors.advertiser_density,
    high.slice.supply_anchors.advertiser_density,
  );
  return (domainComponent + advertiserComponent) / 2;
};

// Composition (mapping-law.md step 3): disagreement widens the band on each side by the
// margin the corroborating placement lies beyond the spread; each absent signal component
// widens by the fixed margin and never demotes.
export const composeBand = (
  dot: number,
  spread: number,
  coverage: number,
  saturation: number | null,
  absentSignals: string[],
): { band: [number, number]; widenings: string[] } => {
  const widenings: string[] = [];
  let halfWidth = spread;
  const widenFor = (label: string, placement: number): void => {
    const disagreement = Math.abs(placement - dot) - halfWidth;
    if (disagreement > 0) {
      halfWidth += disagreement;
      widenings.push(`${label} disagreement widened the band by ${disagreement.toFixed(4)} per side`);
    }
  };
  widenFor("coverage", coverage);
  if (saturation !== null) widenFor("saturation", saturation);
  for (const absent of absentSignals) {
    halfWidth += ABSENT_SIGNAL_MARGIN;
    widenings.push(`absent ${absent} signal widened the band by ${ABSENT_SIGNAL_MARGIN} per side`);
  }
  return { band: [clamp01(dot - halfWidth), clamp01(dot + halfWidth)], widenings };
};

const scoreCurve = (
  input: CurveInput,
  references: Array<{ known_position: number; slice: SnapshotMarketSlice }> | null,
): CurveScore => {
  const { dot, spread } = centerOfMass(input.classified_corpus);
  const expectedVolume = input.predicted_queries.reduce((sum, query) => sum + query.expected_volume, 0);
  if (expectedVolume <= 0) {
    throw new ScorerHalt("EMPTY_PREDICTION", `curve=${input.curve} predicted-at-maturity expectation is not positive`);
  }
  const coverageRatio = input.measured_volume_on_predicted / expectedVolume;
  const coverage = coveragePlacement(coverageRatio);
  const saturation = references === null ? null : saturationPlacement(input.supply, references);
  const absentSignals = [
    ...(references === null ? ["supply-normalization-anchors"] : []),
    ...(input.supply.distinct_ranking_domains === null ? ["distinct-ranking-domains"] : []),
    ...(input.supply.advertiser_density === null ? ["advertiser-density"] : []),
  ];
  const { band, widenings } = composeBand(dot, spread, coverage, saturation, absentSignals);
  return {
    curve: input.curve,
    dot,
    band,
    tribe_volume_shares: tribeVolumeShares(input.classified_corpus),
    excluded_rows: input.classified_corpus.length - includedRows(input.classified_corpus).length,
    signals: {
      coverage_ratio: coverageRatio,
      coverage_placement: coverage,
      saturation_placement: saturation,
      advertiser_density_absent: input.supply.advertiser_density === null,
    },
    band_widenings: widenings,
  };
};

const marketReferences = (
  snapshot: CalibrationSnapshot,
  market: string,
): Array<{ category: string; known_position: number; known_rank: number; slice: SnapshotMarketSlice }> | null => {
  const resolved = snapshot.reference_categories.map((reference) => {
    const slice = reference.markets[market];
    return slice === undefined
      ? null
      : { category: reference.category, known_position: reference.known_position, known_rank: reference.known_rank, slice };
  });
  return resolved.every((entry) => entry !== null)
    ? (resolved as Array<{ category: string; known_position: number; known_rank: number; slice: SnapshotMarketSlice }>)
    : null;
};

export const calibrationCheck = (
  references: Array<{ category: string; known_rank: number; slice: SnapshotMarketSlice }>,
): CalibrationVerdict => {
  const scored = references
    .map((reference) => ({ category: reference.category, known_rank: reference.known_rank, dot: centerOfMass(reference.slice.classified_corpus).dot }))
    .sort((a, b) => a.dot - b.dot);
  const expected = [...references].sort((a, b) => a.known_rank - b.known_rank).map((reference) => reference.category);
  const scoredOrder = scored.map((entry) => entry.category);
  return {
    verdict: scoredOrder.join("|") === expected.join("|") ? "pass" : "fail",
    scored_order: scoredOrder,
    expected_order: expected,
  };
};

const stalenessWarnings = (
  references: Array<{ category: string; slice: SnapshotMarketSlice }>,
  scoredAt: string,
): string[] => {
  const scoredMs = Date.parse(scoredAt);
  return references
    .filter((reference) => scoredMs - Date.parse(reference.slice.recorded_at) > SNAPSHOT_STALENESS_DAYS * 86_400_000)
    .map((reference) => `reference slice ${reference.category} recorded ${reference.slice.recorded_at} is older than ${SNAPSHOT_STALENESS_DAYS} days at scoring date ${scoredAt}`);
};

export const scoreDiffusionCurve = (
  artifacts: RecordedArtifacts,
  snapshot: CalibrationSnapshot | null,
): VerificationBundle => {
  if (artifacts.budget.actual_units > HARD_CEILING_UNITS) {
    throw new ScorerHalt(
      "BUDGET_CEILING_EXCEEDED",
      `actual_units=${artifacts.budget.actual_units} exceeds the hard per-run ceiling ${HARD_CEILING_UNITS}`,
    );
  }
  requireCompleteCurveSet(artifacts.curves);
  const references = snapshot === null ? null : marketReferences(snapshot, artifacts.market);
  const calibration: CalibrationVerdict = snapshot === null
    ? { verdict: "not-run", reason: "calibration snapshot absent" }
    : snapshot.snapshot_status === "seed"
      ? { verdict: "not-run", reason: "calibration snapshot is seed; promote snapshot before modeled placement" }
      : references === null
      ? { verdict: "not-run", reason: `snapshot has no reference slice for market=${artifacts.market}` }
      : calibrationCheck(references);
  const outcome: ScorerOutcome = calibration.verdict === "pass"
    ? { state: "calibrated-pass", provenance: "modeled (semantic-mix)" }
    : calibration.verdict === "fail"
      ? { state: "calibrated-fail", provenance: "analyst/directional", demotion_reason: "calibration rank-order check failed" }
      : { state: "demoted", provenance: "analyst/directional", demotion_reason: calibration.reason };
  return {
    bundle_version: "1.0.0",
    scorer_version: SCORER_VERSION,
    client_slug: artifacts.client_slug,
    market: artifacts.market,
    language: artifacts.language,
    codebook_version: artifacts.codebook_version,
    reference_set: {
      snapshot_version: snapshot?.snapshot_version ?? null,
      snapshot_status: snapshot?.snapshot_status ?? null,
      staleness_warnings: references === null ? [] : stalenessWarnings(references, artifacts.scored_at),
    },
    curves: artifacts.curves.map((curve) => scoreCurve(curve, references)),
    calibration,
    budget: {
      projected_units: artifacts.budget.projected_units,
      actual_units: artifacts.budget.actual_units,
      hard_ceiling: HARD_CEILING_UNITS,
      target: TARGET_UNITS,
      over_target: artifacts.budget.actual_units > TARGET_UNITS,
    },
    outcome,
    reproducibility_hash: reproducibilityHash(artifacts, snapshot?.snapshot_version ?? null),
    scorer_inputs: artifacts,
  };
};

const readJsonFile = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

const writeJsonAtomic = (path: string, value: unknown): void => {
  const tempPath = join(dirname(path), `.${basename(path)}.tmp`);
  writeFileSync(tempPath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  renameSync(tempPath, path);
};

const DEFAULT_SNAPSHOT_PATH = join(
  import.meta.dir,
  "../../_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json",
);

const argValue = (args: string[], flag: string): string => {
  const index = args.indexOf(flag);
  if (index === -1 || args[index + 1] === undefined) throw new ScorerHalt("MISSING_INPUT", flag);
  return args[index + 1];
};

const optionalArgValue = (args: string[], flag: string): string | undefined => {
  const index = args.indexOf(flag);
  if (index === -1) return undefined;
  if (args[index + 1] === undefined) throw new ScorerHalt("MISSING_INPUT", flag);
  return args[index + 1];
};

export const runScorer = (inputPath: string, outputPath: string, snapshotPath: string): VerificationBundle => {
  const artifacts = readJsonFile<RecordedArtifacts>(inputPath);
  const snapshot = existsSync(snapshotPath) ? readJsonFile<CalibrationSnapshot>(snapshotPath) : null;
  const bundle = scoreDiffusionCurve(artifacts, snapshot);
  writeJsonAtomic(outputPath, bundle);
  return bundle;
};

const main = (): void => {
  const args = process.argv.slice(2);
  const bundle = runScorer(
    argValue(args, "--input"),
    argValue(args, "--output"),
    optionalArgValue(args, "--snapshot") ?? DEFAULT_SNAPSHOT_PATH,
  );
  console.log(`score-diffusion-curve ${bundle.outcome.state} hash=${bundle.reproducibility_hash}`);
};

if (import.meta.main) {
  main();
}
