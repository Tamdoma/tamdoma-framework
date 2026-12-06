import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  CalibrationSnapshot,
  ClassifiedRow,
  CurveInput,
  RecordedArtifacts,
  scoreDiffusionCurve,
} from "../score-diffusion-curve";

const TRACKED_SNAPSHOT_PATH = join(
  import.meta.dir,
  "../../../_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json",
);

const CODEBOOK_PATH = join(
  import.meta.dir,
  "../../../_shared/libraries/diffusion-curve-method/tribe-codebook.md",
);

const trackedSnapshot = (): CalibrationSnapshot =>
  JSON.parse(readFileSync(TRACKED_SNAPSHOT_PATH, "utf8")) as CalibrationSnapshot;

const promotedSnapshot = (): CalibrationSnapshot => ({
  ...trackedSnapshot(),
  snapshot_status: "promoted",
});

const earlyCorpus = (): ClassifiedRow[] => [
  { keyword: "how does the mechanism work", volume: 900, tribe: "innovator", classification_basis: "mechanism words" },
  { keyword: "mechanism vs old way", volume: 700, tribe: "early-adopter", classification_basis: "replacement words" },
  { keyword: "best mechanism vendor", volume: 200, tribe: "pragmatist", classification_basis: "proof/price/comparison words" },
];

const offerCorpus = (): ClassifiedRow[] => [
  { keyword: "best offer for team", volume: 900, tribe: "pragmatist", classification_basis: "proof/price/comparison words" },
  { keyword: "offer pricing", volume: 700, tribe: "pragmatist", classification_basis: "proof/price/comparison words" },
  { keyword: "offer login", volume: 200, tribe: "late-majority", classification_basis: "default/brand words" },
];

const mechanismCurve = (): CurveInput => ({
  curve: "mechanism",
  predicted_queries: [
    { keyword: "best mechanism vendor", source: "analog-transfer", expected_volume: 5000 },
    { keyword: "mechanism pricing", source: "llm-jtbd", expected_volume: 3000 },
  ],
  classified_corpus: earlyCorpus(),
  measured_volume_on_predicted: 800,
  supply: { distinct_ranking_domains: 45, advertiser_density: 15, provider: "google-ads-transparency-center", observed_at: "2026-07-08" },
});

const offerCurve = (): CurveInput => ({
  curve: "offer",
  predicted_queries: [
    { keyword: "best offer for team", source: "analog-transfer", expected_volume: 4000 },
    { keyword: "offer pricing", source: "llm-jtbd", expected_volume: 2500 },
  ],
  classified_corpus: offerCorpus(),
  measured_volume_on_predicted: 1200,
  supply: { distinct_ranking_domains: 52, advertiser_density: 20, provider: "google-ads-transparency-center", observed_at: "2026-07-08" },
});

const artifacts = (overrides: Partial<RecordedArtifacts> = {}): RecordedArtifacts => ({
  client_slug: "fixture-client",
  market: "us",
  language: "en",
  scored_at: "2026-07-09",
  codebook_version: "1.1.0",
  budget: { projected_units: 4200, actual_units: 4650 },
  curves: [mechanismCurve(), offerCurve()],
  ...overrides,
});

test("same recorded input produces the same band and hash", () => {
  const first = scoreDiffusionCurve(artifacts(), promotedSnapshot());
  const second = scoreDiffusionCurve(artifacts(), promotedSnapshot());
  expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  expect(second.reproducibility_hash).toBe(first.reproducibility_hash);
  expect(first.reproducibility_hash).toMatch(/^[0-9a-f]{64}$/);
});

test("hash changes when the recorded input changes", () => {
  const base = scoreDiffusionCurve(artifacts(), promotedSnapshot());
  const shifted = scoreDiffusionCurve(artifacts({ codebook_version: "1.1.1" }), promotedSnapshot());
  expect(shifted.reproducibility_hash).not.toBe(base.reproducibility_hash);
});

test("fixture, snapshot, and codebook versions are equal", () => {
  const frontmatterVersion = readFileSync(CODEBOOK_PATH, "utf8").match(/^version: "([^"]+)"$/m)?.[1];
  expect(frontmatterVersion).toBe("1.1.0");
  expect(trackedSnapshot().codebook_version).toBe(frontmatterVersion);
  expect(artifacts().codebook_version).toBe(frontmatterVersion);
});

test("tracked seed snapshot demotes instead of shipping modeled provenance", () => {
  const bundle = scoreDiffusionCurve(artifacts(), trackedSnapshot());
  expect(bundle.calibration).toEqual({
    verdict: "not-run",
    reason: "calibration snapshot is seed; promote snapshot before modeled placement",
  });
  expect(bundle.outcome).toEqual({
    state: "demoted",
    provenance: "analyst/directional",
    demotion_reason: "calibration snapshot is seed; promote snapshot before modeled placement",
  });
  expect(bundle.reference_set.snapshot_status).toBe("seed");
});

test("missing or duplicate curve subjects refuse to score", () => {
  expect(() => scoreDiffusionCurve(artifacts({ curves: [mechanismCurve()] }), promotedSnapshot())).toThrow("CURVE_SUBJECT_CONTRACT");
  expect(() => scoreDiffusionCurve(artifacts({ curves: [mechanismCurve(), mechanismCurve()] }), promotedSnapshot())).toThrow("CURVE_SUBJECT_CONTRACT");
});

test("mis-ordered reference corpus fails calibration and stamps calibrated-fail", () => {
  const snapshot = promotedSnapshot();
  const early = snapshot.reference_categories.find((reference) => reference.known_rank === 1);
  const late = snapshot.reference_categories.find((reference) => reference.known_rank === 3);
  const earlyRows = early!.markets.us.classified_corpus;
  early!.markets.us.classified_corpus = late!.markets.us.classified_corpus;
  late!.markets.us.classified_corpus = earlyRows;
  const bundle = scoreDiffusionCurve(artifacts(), snapshot);
  expect(bundle.calibration.verdict).toBe("fail");
  expect(bundle.outcome).toEqual({
    state: "calibrated-fail",
    provenance: "analyst/directional",
    demotion_reason: "calibration rank-order check failed",
  });
});

test("actual units above the hard ceiling refuse to score", () => {
  const input = artifacts({ budget: { projected_units: 60_000, actual_units: 50_001 } });
  expect(() => scoreDiffusionCurve(input, promotedSnapshot())).toThrow("BUDGET_CEILING_EXCEEDED");
});

test("absent snapshot demotes with the scorer-stamped reason", () => {
  const bundle = scoreDiffusionCurve(artifacts(), null);
  expect(bundle.outcome).toEqual({
    state: "demoted",
    provenance: "analyst/directional",
    demotion_reason: "calibration snapshot absent",
  });
  expect(bundle.calibration).toEqual({ verdict: "not-run", reason: "calibration snapshot absent" });
  expect(bundle.reference_set.snapshot_version).toBeNull();
});

test("market without a reference slice demotes instead of guessing", () => {
  const bundle = scoreDiffusionCurve(artifacts({ market: "de" }), promotedSnapshot());
  expect(bundle.outcome.state).toBe("demoted");
  expect(bundle.calibration).toEqual({ verdict: "not-run", reason: "snapshot has no reference slice for market=de" });
});
