import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseCsvRows, readJsonFile, RebuildRefusal } from "./pull-rebuild";

// Deterministic run-over-run diff against the promoted prior pack. Implements
// libraries/run-diff-contract.md: the deliverables tree is the only prior
// state store, and every missing or unparseable input refuses with a
// DiffRefusal instead of inventing a value. CSV and JSON helpers are reused
// from lib/pull-rebuild.ts; there is no second parser.

export class DiffRefusal extends Error {
  readonly code: string;
  readonly detail: string;

  constructor(code: string, detail: string) {
    super(`${code}: ${detail}`);
    this.name = "DiffRefusal";
    this.code = code;
    this.detail = detail;
  }
}

type JsonObject = Record<string, unknown>;
export type SurgeFinding = JsonObject;
export type CoverageState = "zero" | "one" | "covered" | "unavailable";

export interface BucketDistribution {
  branded: number;
  naked_url: number;
  exact_match: number;
  generic: number;
  other_spam: number;
  total: number;
}

export interface BucketDelta {
  branded: number;
  naked_url: number;
  exact_match: number;
  generic: number;
  other_spam: number;
}

export interface BenchmarkCell {
  current: number | null;
  prior: number | null;
  delta: number | null;
}

export interface RunDiff {
  baseline: boolean;
  prior_run_id: string | null;
  current_run_id: string;
  migration_baseline?: { reason: string };
  coverage_baseline?: { reason: string };
  bucket_distribution: {
    target: { current: BucketDistribution; prior: BucketDistribution; delta: BucketDelta };
  };
  cluster_shape: {
    added_clusters: string[];
    removed_clusters: string[];
    per_cluster: Record<string, { current_count: number | null; prior_count: number | null; delta: number | null }>;
  };
  surge_clusters: {
    new_surges: SurgeFinding[];
    resolved_surges: SurgeFinding[];
    persisting_surges: SurgeFinding[];
  };
  brand_share: { current: number; prior: number; delta: number; counting_changed?: true; counting_note?: string };
  toxic_tail: { new_flagged_domains: string[]; no_longer_flagged: string[]; persistent: string[] };
  service_page_coverage: Record<string, { current_state: CoverageState; prior_state: CoverageState; changed: boolean }>;
  competitor_benchmark: Record<string, { target: BenchmarkCell; competitor_median: BenchmarkCell }>;
}

interface BenchmarkTable {
  segmented: boolean;
  rows: Map<string, { target: number; competitor_median: number }>;
}

export interface CurrentInputs {
  buckets: BucketDistribution;
  brandShare: number;
  clusters: Map<string, number>;
  benchmark: BenchmarkTable;
  surges: Map<string, SurgeFinding>;
  coverage: Map<string, CoverageState>;
  flaggedHosts: string[];
}

export interface PriorInputs {
  runId: string;
  schemaVersion: number;
  buckets: BucketDistribution;
  brandShare: number;
  clusters: Map<string, number>;
  benchmark: BenchmarkTable;
  surges: Map<string, SurgeFinding>;
  coverage: Map<string, CoverageState>;
  coverageBaseline: boolean;
  flaggedHosts: string[];
}

type PriorPack =
  | { kind: "absent" }
  | { kind: "migration" }
  | { kind: "ready"; inputs: PriorInputs };

const BUCKETS = ["branded", "naked_url", "exact_match", "generic", "other_spam"] as const;
const COVERAGE_STATES = new Set<string>(["zero", "one", "covered", "unavailable"]);
const ACCEPTED_PRIOR_SCHEMA_VERSIONS = new Set<number>([1, 2]);
const SURGE_DETECTOR = "patent-surge-detection";
const MIGRATION_REASON = "prior competitor-benchmark.csv is blended and current run is segmented";
// Disclosure only: schema_version 1 priors counted brand share under the old
// rules, so the delta across that boundary is not like-for-like.
const COUNTING_CHANGED_NOTE =
  "brand share counting rules changed between the prior pack's schema_version 1 and this run's schema_version 2";
const COVERAGE_BASELINE_REASON = "prior coverage_findings predate inventory crawl_date";
const PRIOR_ARTIFACTS = ["findings.json", "classification.csv", "cluster.csv", "competitor-benchmark.csv"] as const;

const readCsvGrid = (path: string, code: string): string[][] => {
  try {
    return parseCsvRows(readFileSync(path, "utf8"), path);
  } catch (error) {
    if (error instanceof RebuildRefusal) throw new DiffRefusal(code, error.detail);
    throw error;
  }
};

const readJsonValue = (path: string, code: string): unknown => {
  try {
    return readJsonFile<unknown>(path);
  } catch {
    throw new DiffRefusal(code, path);
  }
};

const readJsonObject = (path: string, code: string): JsonObject => {
  const value = readJsonValue(path, code);
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new DiffRefusal(code, path);
  }
  return value as JsonObject;
};

const requireCurrentFile = (path: string): void => {
  if (!existsSync(path)) throw new DiffRefusal("MISSING_INPUT", path);
};

// First occurrence wins for duplicated header names, matching pull-rebuild.
const headerIndex = (grid: string[][], path: string, code: string, required: string[]): Map<string, number> => {
  const header = grid[0];
  if (header === undefined) throw new DiffRefusal(code, `${path}: empty csv`);
  const index = new Map<string, number>();
  header.forEach((name, position) => {
    const cleaned = position === 0 ? name.replace(/^\uFEFF/, "") : name;
    if (!index.has(cleaned)) index.set(cleaned, position);
  });
  for (const column of required) {
    if (!index.has(column)) throw new DiffRefusal(code, `${path}: missing column ${column}`);
  }
  return index;
};

const strictNumber = (cell: string | undefined, path: string, code: string, label: string): number => {
  const text = cell ?? "";
  const value = Number(text);
  if (text.trim() === "" || !Number.isFinite(value)) {
    throw new DiffRefusal(code, `${path}: non-numeric ${label}`);
  }
  return value;
};

const bucketDistribution = (path: string, code: string): BucketDistribution => {
  const grid = readCsvGrid(path, code);
  const index = headerIndex(grid, path, code, ["bucket", "count"]);
  const counts: BucketDistribution = { branded: 0, naked_url: 0, exact_match: 0, generic: 0, other_spam: 0, total: 0 };
  for (const row of grid.slice(1)) {
    const bucket = row[index.get("bucket")!] ?? "";
    if (!(BUCKETS as readonly string[]).includes(bucket)) {
      throw new DiffRefusal(code, `${path}: unknown bucket ${bucket}`);
    }
    counts[bucket as keyof BucketDelta] += strictNumber(row[index.get("count")!], path, code, `count for bucket ${bucket}`);
  }
  counts.total = counts.branded + counts.naked_url + counts.exact_match + counts.generic + counts.other_spam;
  return counts;
};

const clusterCounts = (path: string, code: string): Map<string, number> => {
  const grid = readCsvGrid(path, code);
  const index = headerIndex(grid, path, code, ["cluster_signature", "link_count"]);
  const counts = new Map<string, number>();
  for (const row of grid.slice(1)) {
    const signature = row[index.get("cluster_signature")!] ?? "";
    if (signature === "") throw new DiffRefusal(code, `${path}: empty cluster_signature`);
    counts.set(signature, strictNumber(row[index.get("link_count")!], path, code, `link_count for cluster ${signature}`));
  }
  return counts;
};

// Segmented rows carry a leading cluster_id column; the benchmark writer
// orders it first. Anything else in the header is ignored.
const benchmarkSegmented = (grid: string[][]): boolean =>
  ((grid[0] ?? [])[0] ?? "").replace(/^\uFEFF/, "") === "cluster_id";

const benchmarkTable = (grid: string[][], path: string, code: string): BenchmarkTable => {
  const segmented = benchmarkSegmented(grid);
  const index = headerIndex(grid, path, code, segmented
    ? ["cluster_id", "metric", "target", "competitor_median"]
    : ["metric", "target", "competitor_median"]);
  const rows = new Map<string, { target: number; competitor_median: number }>();
  for (const row of grid.slice(1)) {
    const metric = row[index.get("metric")!] ?? "";
    const key = segmented ? `${row[index.get("cluster_id")!] ?? ""}|${metric}` : metric;
    rows.set(key, {
      target: strictNumber(row[index.get("target")!], path, code, `target for ${key}`),
      competitor_median: strictNumber(row[index.get("competitor_median")!], path, code, `competitor_median for ${key}`),
    });
  }
  return { segmented, rows };
};

// ISO week bucket for derived surge signatures: YYYY-Www over the Thursday of
// window_start's week.
const isoWeek = (windowStart: string): string => {
  const dayMs = 86_400_000;
  const date = new Date(`${windowStart.slice(0, 10)}T00:00:00Z`);
  const isoDay = ((date.getUTCDay() + 6) % 7) + 1;
  const thursday = new Date(date.getTime() + (4 - isoDay) * dayMs);
  const year = thursday.getUTCFullYear();
  const week = Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / dayMs / 7) + 1;
  return `${year}-W${String(week).padStart(2, "0")}`;
};

const surgeSignature = (finding: JsonObject, path: string, code: string): string => {
  const evidence = finding.evidence;
  const metrics = typeof evidence === "object" && evidence !== null ? (evidence as JsonObject).metrics : undefined;
  if (typeof metrics !== "object" || metrics === null) {
    throw new DiffRefusal(code, `${path}: surge finding missing evidence.metrics`);
  }
  const record = metrics as JsonObject;
  if (typeof record.surge_id === "string" && record.surge_id !== "") return record.surge_id;
  const windowStart = record.window_start;
  const windowLinkCount = record.window_link_count;
  if (typeof windowStart !== "string" || Number.isNaN(Date.parse(windowStart.slice(0, 10)))) {
    throw new DiffRefusal(code, `${path}: invalid window_start ${String(windowStart)}`);
  }
  if (typeof windowLinkCount !== "number" || !(windowLinkCount > 0)) {
    throw new DiffRefusal(code, `${path}: invalid window_link_count ${String(windowLinkCount)}`);
  }
  return `${isoWeek(windowStart)}|${Math.floor(Math.log2(windowLinkCount))}`;
};

const surgeFindings = (value: unknown, path: string, code: string): Map<string, SurgeFinding> => {
  if (!Array.isArray(value)) throw new DiffRefusal(code, `${path}: expected array of findings`);
  const findings = new Map<string, SurgeFinding>();
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) {
      throw new DiffRefusal(code, `${path}: non-object finding`);
    }
    const finding = entry as JsonObject;
    if (finding.detector_id !== SURGE_DETECTOR) continue;
    if (finding.pattern_name === "no surge detected") continue;
    findings.set(surgeSignature(finding, path, code), finding);
  }
  return findings;
};

const coverageStates = (value: unknown, path: string, code: string): Map<string, CoverageState> => {
  if (!Array.isArray(value)) throw new DiffRefusal(code, `${path}: expected array of coverage findings`);
  const states = new Map<string, CoverageState>();
  value.forEach((entry, position) => {
    const record = typeof entry === "object" && entry !== null ? (entry as JsonObject) : {};
    const signature = typeof record.cluster_signature === "string" ? record.cluster_signature : "";
    const status = record.coverage_status;
    if (signature === "" || typeof status !== "string" || !COVERAGE_STATES.has(status)) {
      throw new DiffRefusal(
        "UNKNOWN_COVERAGE_STATE",
        `${path}: cluster_signature=${signature === "" ? `row ${position}` : signature} coverage_status=${String(status)}`,
      );
    }
    states.set(signature, status as CoverageState);
  });
  return states;
};

const flaggedHosts = (value: unknown, detail: string, code: string): string[] => {
  if (!Array.isArray(value) || value.some((host) => typeof host !== "string")) {
    throw new DiffRefusal(code, detail);
  }
  return value;
};

const brandShare = (buckets: BucketDistribution): number =>
  buckets.total === 0 ? 0 : buckets.branded / buckets.total;

const readCurrentInputs = (runRoot: string): CurrentInputs => {
  const paths = {
    classification: join(runRoot, "classification.csv"),
    cluster: join(runRoot, "cluster.csv"),
    benchmark: join(runRoot, "competitor-benchmark.csv"),
    shares: join(runRoot, "analysis", "shares.json"),
    surges: join(runRoot, "analysis", "surge-findings.json"),
    toxic: join(runRoot, "raw", "toxic-links-summary.json"),
    coverage: join(runRoot, "analysis", "coverage-findings.json"),
  };
  for (const path of Object.values(paths)) requireCurrentFile(path);

  const buckets = bucketDistribution(paths.classification, "INVALID_INPUT");
  const share = brandShare(buckets);
  const shares = readJsonObject(paths.shares, "INVALID_INPUT");
  if (typeof shares.brand_share !== "number" || shares.brand_share !== share) {
    throw new DiffRefusal("INVALID_INPUT", `${paths.shares}: brand_share`);
  }
  const toxic = readJsonObject(paths.toxic, "INVALID_INPUT");
  return {
    buckets,
    brandShare: share,
    clusters: clusterCounts(paths.cluster, "INVALID_INPUT"),
    benchmark: benchmarkTable(readCsvGrid(paths.benchmark, "INVALID_INPUT"), paths.benchmark, "INVALID_INPUT"),
    surges: surgeFindings(readJsonValue(paths.surges, "INVALID_INPUT"), paths.surges, "INVALID_INPUT"),
    coverage: coverageStates(readJsonValue(paths.coverage, "INVALID_INPUT"), paths.coverage, "INVALID_INPUT"),
    flaggedHosts: flaggedHosts(toxic.flagged_hosts, `${paths.toxic}: flagged_hosts`, "MISSING_CURRENT_FLAGGED_HOSTS"),
  };
};

// Check order is contractual: pack presence -> artifact presence -> segmented
// migration -> schema version -> artifact content.
const readPriorPack = (packDir: string, currentSegmented: boolean): PriorPack => {
  if (!existsSync(packDir)) return { kind: "absent" };
  const missing = PRIOR_ARTIFACTS.filter((name) => !existsSync(join(packDir, name)));
  if (missing.length > 0) {
    throw new DiffRefusal("MISSING_PRIOR_ARTIFACT", `prior pack incomplete; missing ${missing[0]}`);
  }

  const benchmarkPath = join(packDir, "competitor-benchmark.csv");
  const benchmarkGrid = readCsvGrid(benchmarkPath, "INVALID_PRIOR_ARTIFACT");
  if (currentSegmented && !benchmarkSegmented(benchmarkGrid)) return { kind: "migration" };

  const findingsPath = join(packDir, "findings.json");
  const findings = readJsonObject(findingsPath, "INVALID_PRIOR_ARTIFACT");
  const reported = findings.schema_version === undefined ? 0 : findings.schema_version;
  if (typeof reported !== "number" || !ACCEPTED_PRIOR_SCHEMA_VERSIONS.has(reported)) {
    throw new DiffRefusal(
      "PRIOR_SCHEMA_VERSION",
      `prior findings.json schema_version=${String(reported)}, expected 1 or 2`,
    );
  }
  if (typeof findings.run_id !== "string" || findings.run_id === "") {
    throw new DiffRefusal("INVALID_PRIOR_ARTIFACT", `${findingsPath}: run_id`);
  }
  const buckets = bucketDistribution(join(packDir, "classification.csv"), "INVALID_PRIOR_ARTIFACT");
  const toxicity = findings.toxicity_summary;
  const coverageFindings = findings.coverage_findings;
  const coverage = coverageStates(coverageFindings, `${findingsPath}: coverage_findings`, "INVALID_PRIOR_ARTIFACT");
  // Pre-inventory packs carry coverage entries without crawl_date; the run
  // then diffs current states against no trustworthy prior baseline.
  const coverageBaseline =
    Array.isArray(coverageFindings) &&
    coverageFindings.every((entry) => typeof (entry as JsonObject).crawl_date !== "string");
  return {
    kind: "ready",
    inputs: {
      runId: findings.run_id,
      schemaVersion: reported,
      buckets,
      brandShare: brandShare(buckets),
      clusters: clusterCounts(join(packDir, "cluster.csv"), "INVALID_PRIOR_ARTIFACT"),
      benchmark: benchmarkTable(benchmarkGrid, benchmarkPath, "INVALID_PRIOR_ARTIFACT"),
      surges: surgeFindings(findings.patent_findings, `${findingsPath}: patent_findings`, "INVALID_PRIOR_ARTIFACT"),
      coverage,
      coverageBaseline,
      flaggedHosts: flaggedHosts(
        typeof toxicity === "object" && toxicity !== null ? (toxicity as JsonObject).flagged_hosts : undefined,
        `${findingsPath}: toxicity_summary.flagged_hosts`,
        "MISSING_PRIOR_FLAGGED_HOSTS",
      ),
    },
  };
};

const ZERO_BUCKETS: BucketDistribution = {
  branded: 0,
  naked_url: 0,
  exact_match: 0,
  generic: 0,
  other_spam: 0,
  total: 0,
};

const bucketDelta = (current: BucketDistribution, prior: BucketDistribution): BucketDelta => ({
  branded: current.branded - prior.branded,
  naked_url: current.naked_url - prior.naked_url,
  exact_match: current.exact_match - prior.exact_match,
  generic: current.generic - prior.generic,
  other_spam: current.other_spam - prior.other_spam,
});

const diffClusterShape = (
  current: Map<string, number>,
  prior: Map<string, number>,
): RunDiff["cluster_shape"] => {
  const signatures = [...new Set([...current.keys(), ...prior.keys()])].sort();
  const perCluster: RunDiff["cluster_shape"]["per_cluster"] = {};
  for (const signature of signatures) {
    const currentCount = current.get(signature) ?? null;
    const priorCount = prior.get(signature) ?? null;
    perCluster[signature] = {
      current_count: currentCount,
      prior_count: priorCount,
      delta: currentCount === null || priorCount === null ? null : currentCount - priorCount,
    };
  }
  return {
    added_clusters: signatures.filter((signature) => !prior.has(signature)),
    removed_clusters: signatures.filter((signature) => !current.has(signature)),
    per_cluster: perCluster,
  };
};

const diffSurges = (
  current: Map<string, SurgeFinding>,
  prior: Map<string, SurgeFinding>,
): RunDiff["surge_clusters"] => {
  const sortBySignature = (map: Map<string, SurgeFinding>, signatures: string[]): SurgeFinding[] =>
    [...signatures].sort().map((signature) => map.get(signature)!);
  const newKeys = [...current.keys()].filter((signature) => !prior.has(signature));
  const resolvedKeys = [...prior.keys()].filter((signature) => !current.has(signature));
  const persistingKeys = [...current.keys()].filter((signature) => prior.has(signature));
  return {
    new_surges: sortBySignature(current, newKeys),
    resolved_surges: sortBySignature(prior, resolvedKeys),
    persisting_surges: sortBySignature(current, persistingKeys),
  };
};

const diffCoverage = (
  current: Map<string, CoverageState>,
  prior: Map<string, CoverageState>,
  coverageBaseline: boolean,
): RunDiff["service_page_coverage"] => {
  const signatures = [...new Set([...current.keys(), ...prior.keys()])].sort();
  const rows: RunDiff["service_page_coverage"] = {};
  for (const signature of signatures) {
    const currentState = current.get(signature) ?? "unavailable";
    const priorState = coverageBaseline ? "unavailable" : (prior.get(signature) ?? "unavailable");
    rows[signature] = {
      current_state: currentState,
      prior_state: priorState,
      changed: currentState !== "unavailable" && priorState !== "unavailable" && currentState !== priorState,
    };
  }
  return rows;
};

const diffBenchmark = (
  current: BenchmarkTable,
  prior: BenchmarkTable,
): RunDiff["competitor_benchmark"] => {
  const cell = (currentValue: number | null, priorValue: number | null): BenchmarkCell => ({
    current: currentValue,
    prior: priorValue,
    delta: currentValue === null || priorValue === null ? null : currentValue - priorValue,
  });
  const keys = [...new Set([...current.rows.keys(), ...prior.rows.keys()])].sort();
  const rows: RunDiff["competitor_benchmark"] = {};
  for (const key of keys) {
    const currentRow = current.rows.get(key);
    const priorRow = prior.rows.get(key);
    rows[key] = {
      target: cell(currentRow?.target ?? null, priorRow?.target ?? null),
      competitor_median: cell(currentRow?.competitor_median ?? null, priorRow?.competitor_median ?? null),
    };
  }
  return rows;
};

// Baseline sentinel: every set and dimension emits empty; current bucket and
// brand values are reported against prior zeros.
const baselineDiff = (
  current: CurrentInputs,
  currentRunId: string,
  migration: boolean,
): RunDiff => ({
  baseline: true,
  prior_run_id: null,
  current_run_id: currentRunId,
  ...(migration ? { migration_baseline: { reason: MIGRATION_REASON } } : {}),
  bucket_distribution: {
    target: {
      current: current.buckets,
      prior: { ...ZERO_BUCKETS },
      delta: bucketDelta(current.buckets, ZERO_BUCKETS),
    },
  },
  cluster_shape: { added_clusters: [], removed_clusters: [], per_cluster: {} },
  surge_clusters: { new_surges: [], resolved_surges: [], persisting_surges: [] },
  brand_share: { current: current.brandShare, prior: 0, delta: current.brandShare },
  toxic_tail: { new_flagged_domains: [], no_longer_flagged: [], persistent: [] },
  service_page_coverage: {},
  competitor_benchmark: {},
});

const runDiff = (
  current: CurrentInputs,
  prior: PriorInputs,
  currentRunId: string,
): RunDiff => {
  const currentFlagged = new Set(current.flaggedHosts);
  const priorFlagged = new Set(prior.flaggedHosts);
  return {
    baseline: false,
    prior_run_id: prior.runId,
    current_run_id: currentRunId,
    ...(prior.coverageBaseline ? { coverage_baseline: { reason: COVERAGE_BASELINE_REASON } } : {}),
    bucket_distribution: {
      target: {
        current: current.buckets,
        prior: prior.buckets,
        delta: bucketDelta(current.buckets, prior.buckets),
      },
    },
    cluster_shape: diffClusterShape(current.clusters, prior.clusters),
    surge_clusters: diffSurges(current.surges, prior.surges),
    brand_share: {
      current: current.brandShare,
      prior: prior.brandShare,
      delta: current.brandShare - prior.brandShare,
      ...(prior.schemaVersion === 1
        ? { counting_changed: true as const, counting_note: COUNTING_CHANGED_NOTE }
        : {}),
    },
    toxic_tail: {
      new_flagged_domains: current.flaggedHosts.filter((host) => !priorFlagged.has(host)).sort(),
      no_longer_flagged: prior.flaggedHosts.filter((host) => !currentFlagged.has(host)).sort(),
      persistent: current.flaggedHosts.filter((host) => priorFlagged.has(host)).sort(),
    },
    service_page_coverage: diffCoverage(current.coverage, prior.coverage, prior.coverageBaseline),
    competitor_benchmark: diffBenchmark(current.benchmark, prior.benchmark),
  };
};

export const diffRunRoot = (manifestPath: string): string =>
  dirname(resolve(manifestPath));

// The deliverables tree is the only prior-state store; run folders are never
// consulted. The path mirrors promote-deliverable.ts's target derivation.
export const priorPackDir = (runRoot: string, siteSlug: string): string =>
  join(
    runRoot,
    "..",
    "..",
    "..",
    "..",
    ".spec",
    "shared",
    "deliverables",
    "seo",
    "backlink-portfolio-audit",
    siteSlug,
  );

export const diffVsPriorRun = (manifestPath: string): RunDiff => {
  const resolved = resolve(manifestPath);
  if (!existsSync(resolved)) throw new DiffRefusal("MISSING_INPUT", resolved);
  const manifest = readJsonObject(resolved, "INVALID_INPUT");
  if (typeof manifest.run_id !== "string" || manifest.run_id === "") {
    throw new DiffRefusal("MISSING_RUN_ID", `${resolved}: run_id`);
  }
  if (typeof manifest.site_slug !== "string" || manifest.site_slug === "") {
    throw new DiffRefusal("INVALID_INPUT", `${resolved}: site_slug`);
  }
  const runRoot = dirname(resolved);
  const current = readCurrentInputs(runRoot);
  const prior = readPriorPack(priorPackDir(runRoot, manifest.site_slug), current.benchmark.segmented);
  if (prior.kind === "absent") return baselineDiff(current, manifest.run_id, false);
  if (prior.kind === "migration") return baselineDiff(current, manifest.run_id, true);
  return runDiff(current, prior.inputs, manifest.run_id);
};
