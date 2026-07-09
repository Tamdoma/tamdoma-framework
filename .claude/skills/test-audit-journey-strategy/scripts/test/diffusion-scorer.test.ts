import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  ABSENT_SIGNAL_MARGIN,
  CalibrationSnapshot,
  ClassifiedRow,
  RecordedArtifacts,
  centerOfMass,
  runScorer,
  scoreDiffusionCurve,
} from "../score-diffusion-curve";

const TRACKED_SNAPSHOT_PATH = join(
  import.meta.dir,
  "../../../_shared/libraries/diffusion-curve-method/calibration-reference/calibration-snapshot.json",
);

const trackedSnapshot = (): CalibrationSnapshot =>
  JSON.parse(readFileSync(TRACKED_SNAPSHOT_PATH, "utf8")) as CalibrationSnapshot;

const earlyCorpus = (): ClassifiedRow[] => [
  { keyword: "how does the mechanism work", volume: 900, tribe: "innovator", classification_basis: "mechanism words" },
  { keyword: "mechanism vs old way", volume: 700, tribe: "early-adopter", classification_basis: "replacement words" },
  { keyword: "best mechanism vendor", volume: 200, tribe: "pragmatist", classification_basis: "proof/price/comparison words" },
];

const artifacts = (overrides: Partial<RecordedArtifacts> = {}): RecordedArtifacts => ({
  client_slug: "fixture-client",
  market: "us",
  language: "en",
  scored_at: "2026-07-09",
  codebook_version: "1.0.0",
  budget: { projected_units: 4200, actual_units: 4650 },
  curves: [
    {
      curve: "mechanism",
      predicted_queries: [
        { keyword: "best mechanism vendor", source: "analog-transfer", expected_volume: 5000 },
        { keyword: "mechanism pricing", source: "llm-jtbd", expected_volume: 3000 },
      ],
      classified_corpus: earlyCorpus(),
      measured_volume_on_predicted: 800,
      supply: { distinct_ranking_domains: 45, advertiser_density: 15, provider: "google-ads-transparency-center", observed_at: "2026-07-08" },
    },
  ],
  ...overrides,
});

test("same recorded input produces the same band and hash", () => {
  const first = scoreDiffusionCurve(artifacts(), trackedSnapshot());
  const second = scoreDiffusionCurve(artifacts(), trackedSnapshot());
  expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  expect(second.reproducibility_hash).toBe(first.reproducibility_hash);
  expect(first.reproducibility_hash).toMatch(/^[0-9a-f]{64}$/);
});

test("hash changes when the recorded input changes", () => {
  const base = scoreDiffusionCurve(artifacts(), trackedSnapshot());
  const shifted = scoreDiffusionCurve(artifacts({ codebook_version: "1.1.0" }), trackedSnapshot());
  expect(shifted.reproducibility_hash).not.toBe(base.reproducibility_hash);
});

test("tracked seed snapshot passes the rank-order calibration check", () => {
  const bundle = scoreDiffusionCurve(artifacts(), trackedSnapshot());
  expect(bundle.calibration).toEqual({
    verdict: "pass",
    scored_order: ["smart-rings", "video-doorbells", "cloud-accounting-software"],
    expected_order: ["smart-rings", "video-doorbells", "cloud-accounting-software"],
  });
  expect(bundle.outcome).toEqual({ state: "calibrated-pass", provenance: "modeled (semantic-mix)" });
  expect(bundle.reference_set.snapshot_status).toBe("seed");
});

test("mis-ordered reference corpus fails calibration and stamps calibrated-fail", () => {
  const snapshot = trackedSnapshot();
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

test("signal disagreement widens the band beyond the tribe-mix spread", () => {
  const input = artifacts();
  input.curves[0].measured_volume_on_predicted = 7800;
  const bundle = scoreDiffusionCurve(input, trackedSnapshot());
  const { dot, spread } = centerOfMass(input.curves[0].classified_corpus);
  const [low, high] = bundle.curves[0].band;
  expect(high - low).toBeGreaterThan(2 * spread);
  expect(bundle.curves[0].band_widenings.some((entry) => entry.includes("coverage disagreement"))).toBe(true);
  expect(bundle.curves[0].dot).toBeCloseTo(dot, 12);
});

test("missing advertiser density widens the band without demoting", () => {
  const withDensity = scoreDiffusionCurve(artifacts(), trackedSnapshot());
  const input = artifacts();
  input.curves[0].supply.advertiser_density = null;
  const withoutDensity = scoreDiffusionCurve(input, trackedSnapshot());
  const width = (band: [number, number]): number => band[1] - band[0];
  expect(width(withoutDensity.curves[0].band)).toBeGreaterThanOrEqual(
    width(withDensity.curves[0].band) + 2 * ABSENT_SIGNAL_MARGIN - 1e-9,
  );
  expect(withoutDensity.curves[0].signals.advertiser_density_absent).toBe(true);
  expect(withoutDensity.outcome.state).toBe("calibrated-pass");
});

test("actual units above the hard ceiling refuse to score", () => {
  const input = artifacts({ budget: { projected_units: 60_000, actual_units: 50_001 } });
  expect(() => scoreDiffusionCurve(input, trackedSnapshot())).toThrow("BUDGET_CEILING_EXCEEDED");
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
  const bundle = scoreDiffusionCurve(artifacts({ market: "hr" }), trackedSnapshot());
  expect(bundle.outcome.state).toBe("demoted");
  expect(bundle.calibration).toEqual({ verdict: "not-run", reason: "snapshot has no reference slice for market=hr" });
});

test("stale reference slice carries a staleness warning without demoting", () => {
  const bundle = scoreDiffusionCurve(artifacts({ scored_at: "2028-01-01" }), trackedSnapshot());
  expect(bundle.outcome.state).toBe("calibrated-pass");
  expect(bundle.reference_set.staleness_warnings.length).toBe(3);
});

test("excluded ambiguous head terms are dropped from weighting and counted", () => {
  const input = artifacts();
  input.curves[0].classified_corpus.push({
    keyword: "mechanism",
    volume: 99_000,
    tribe: "excluded",
    classification_basis: "excluded-ambiguous-head",
  });
  const bundle = scoreDiffusionCurve(input, trackedSnapshot());
  expect(bundle.curves[0].excluded_rows).toBe(1);
  expect(bundle.curves[0].dot).toBeCloseTo(centerOfMass(earlyCorpus()).dot, 12);
});

test("runScorer writes the bundle beside the part and round-trips the hash", () => {
  const dir = mkdtempSync(join(tmpdir(), "diffusion-scorer-"));
  try {
    const inputPath = join(dir, "recorded-artifacts.json");
    const outputPath = join(dir, "diffusion-curve-bundle.json");
    writeFileSync(inputPath, `${JSON.stringify(artifacts(), null, 2)}\n`, "utf8");
    const bundle = runScorer(inputPath, outputPath, TRACKED_SNAPSHOT_PATH);
    expect(existsSync(outputPath)).toBe(true);
    const written = JSON.parse(readFileSync(outputPath, "utf8")) as { reproducibility_hash: string; outcome: { state: string } };
    expect(written.reproducibility_hash).toBe(bundle.reproducibility_hash);
    expect(written.outcome.state).toBe("calibrated-pass");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
