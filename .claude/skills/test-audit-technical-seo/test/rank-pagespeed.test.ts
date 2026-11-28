import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(import.meta.dir, "..", "scripts", "rank-pagespeed.ts");
const RULE_FILE = join(import.meta.dir, "..", "data", "cwv-thresholds.yaml");
const RECORDED_RUN = join(
  import.meta.dir,
  "..", "..", "..", "..",
  "integrations", "tests", "fixtures", "pagespeed", "recorded-run",
);

// The test's own copy of the published limits; never read back from the rule
// file under test (writer/checker separation in the design).
const EXPECTED_LIMITS: Record<string, { unit: string; good: number; poor: number }> = {
  LCP: { unit: "ms", good: 2500, poor: 4000 },
  INP: { unit: "ms", good: 200, poor: 500 },
  CLS: { unit: "score", good: 0.1, poor: 0.25 },
};

const FIELD_IDS: Record<string, string> = {
  largest_contentful_paint: "LCP",
  interaction_to_next_paint: "INP",
  cumulative_layout_shift: "CLS",
};
const LAB_IDS: Record<string, string> = {
  "largest-contentful-paint": "LCP",
  "cumulative-layout-shift": "CLS",
};

type Band = "good" | "needs_improvement" | "poor";

const expectedBand = (metric: string, value: number): Band => {
  const limits = EXPECTED_LIMITS[metric];
  if (limits === undefined) throw new Error(`no limits for ${metric}`);
  if (value <= limits.good) return "good";
  if (value > limits.poor) return "poor";
  return "needs_improvement";
};

interface RankedMetric {
  p75?: number;
  value?: number;
  unit?: string;
  band?: Band;
  source?: string;
}

const runScript = (runDir: string): { status: number; stdout: string; stderr: string } => {
  const result = spawnSync("bun", [SCRIPT, runDir], { encoding: "utf8" });
  return { status: result.status ?? -1, stdout: result.stdout, stderr: result.stderr };
};

const readRanked = (runDir: string): Record<string, unknown> =>
  JSON.parse(readFileSync(join(runDir, "pagespeed-ranked.json"), "utf8")) as Record<string, unknown>;

const labMeasured = (metrics: Record<string, { value: number; unit: string }>) => ({
  status: "measured",
  score: 0.5,
  metrics,
  opportunities: [],
  run_warnings: [],
  lighthouse_version: "13.5.0",
});

const fieldMeasured = (metrics: Record<string, { p75: number }>) => ({
  status: "measured",
  metrics: Object.fromEntries(
    Object.entries(metrics).map(([id, m]) => [id, { ...m, histogram: { good: 0.8, needs_improvement: 0.1, poor: 0.1 } }]),
  ),
  collection_period: { firstDate: { year: 2026, month: 9, day: 1 }, lastDate: { year: 2026, month: 9, day: 28 } },
});

const seedRun = (dir: string, pagespeed: unknown): string => {
  const runDir = join(dir, "run-1");
  spawnSync("mkdir", ["-p", join(runDir, "raw")]);
  writeFileSync(join(runDir, "pagespeed.json"), JSON.stringify(pagespeed, null, 2), "utf8");
  return runDir;
};

const emptyCounts = { lab: { mobile: { expected: 1, measured: 1 }, desktop: { expected: 1, measured: 1 } },
  field: { PHONE: { expected: 1, measured: 0, no_data: 1 }, DESKTOP: { expected: 1, measured: 0, no_data: 1 } },
  origin_field: { PHONE: { expected: 1, measured: 0, no_data: 1 }, DESKTOP: { expected: 1, measured: 0, no_data: 1 } } };

const minimalFile = (overrides: {
  labMobile?: unknown;
  labDesktop?: unknown;
  fieldPhone?: unknown;
  fieldDesktop?: unknown;
  origin?: Record<string, { PHONE: unknown; DESKTOP: unknown }>;
}) => ({
  run_id: "test-run",
  site: "example-com",
  collected: [{ started: "2026-10-13T00:00:00Z", ended: "2026-10-13T00:01:00Z" }],
  counts: emptyCounts,
  processed: true,
  full_lab_coverage: true,
  urls: [{
    url: "https://example.com/",
    lab: {
      mobile: overrides.labMobile ?? { status: "no_data" },
      desktop: overrides.labDesktop ?? { status: "no_data" },
    },
    field: {
      PHONE: overrides.fieldPhone ?? { status: "no_data" },
      DESKTOP: overrides.fieldDesktop ?? { status: "no_data" },
    },
  }],
  origin_field: overrides.origin ?? {},
});

let tmp: string;

describe("cwv-thresholds rule file", () => {
  test("holds the published limits, sources and check date", async () => {
    const yaml = (await import("js-yaml")).load(readFileSync(RULE_FILE, "utf8")) as {
      source: string[];
      checked: string;
      percentile: number;
      metrics: Record<string, { unit: string; good: number; poor: number }>;
    };
    expect(yaml.checked).toBe("2026-10-13");
    expect(yaml.percentile).toBe(75);
    for (const page of ["lcp", "inp", "cls"]) {
      expect(yaml.source).toContain(`https://web.dev/articles/${page}`);
    }
    for (const [metric, limits] of Object.entries(EXPECTED_LIMITS)) {
      expect(yaml.metrics[metric]).toEqual(limits);
    }
    expect(Object.keys(yaml.metrics).sort()).toEqual(Object.keys(EXPECTED_LIMITS).sort());
  });
});

describe("rank-pagespeed banding", () => {
  const cases: Array<[metric: string, id: string, p75: number, band: Band]> = [
    ["LCP", "largest_contentful_paint", 2500, "good"],
    ["LCP", "largest_contentful_paint", 2501, "needs_improvement"],
    ["LCP", "largest_contentful_paint", 4000, "needs_improvement"],
    ["LCP", "largest_contentful_paint", 4001, "poor"],
    ["INP", "interaction_to_next_paint", 200, "good"],
    ["INP", "interaction_to_next_paint", 201, "needs_improvement"],
    ["INP", "interaction_to_next_paint", 500, "needs_improvement"],
    ["INP", "interaction_to_next_paint", 501, "poor"],
    ["CLS", "cumulative_layout_shift", 0.1, "good"],
    ["CLS", "cumulative_layout_shift", 0.11, "needs_improvement"],
    ["CLS", "cumulative_layout_shift", 0.25, "needs_improvement"],
    ["CLS", "cumulative_layout_shift", 0.26, "poor"],
  ];

  test.each(cases)("field %s %s p75=%d lands in %s", (metric, id, p75, band) => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-"));
    const file = minimalFile({ fieldPhone: fieldMeasured({ [id]: { p75 } }) });
    const runDir = seedRun(tmp, file);
    const { status, stderr } = runScript(runDir);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const ranked = readRanked(runDir) as { urls: { field: { PHONE: { metrics: Record<string, RankedMetric> } } }[] };
    const out = ranked.urls[0]!.field.PHONE.metrics[id]!;
    expect(out.band).toBe(band);
    expect(out.source).toBe("field");
    rmSync(tmp, { recursive: true, force: true });
  });

  test("origin field values are banded once and labelled site-wide", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-"));
    const file = minimalFile({
      origin: {
        "https://example.com": {
          PHONE: fieldMeasured({ largest_contentful_paint: { p75: 2900 }, interaction_to_next_paint: { p75: 300 }, cumulative_layout_shift: { p75: 0.3 } }),
          DESKTOP: { status: "no_data" },
        },
      },
    });
    const runDir = seedRun(tmp, file);
    expect(runScript(runDir).status).toBe(0);
    const ranked = readRanked(runDir) as { origin_field: Record<string, { PHONE: { metrics: Record<string, RankedMetric> } }> };
    const phone = ranked.origin_field["https://example.com"]!.PHONE.metrics;
    expect(phone["largest_contentful_paint"]).toMatchObject({ band: "needs_improvement", source: "field, site-wide" });
    expect(phone["interaction_to_next_paint"]).toMatchObject({ band: "needs_improvement", source: "field, site-wide" });
    expect(phone["cumulative_layout_shift"]).toMatchObject({ band: "poor", source: "field, site-wide" });
    rmSync(tmp, { recursive: true, force: true });
  });

  test("lab LCP and CLS are banded lab; INP and non-CWV audits never carry a band", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-"));
    const file = minimalFile({
      labMobile: labMeasured({
        "largest-contentful-paint": { value: 4200, unit: "millisecond" },
        "cumulative-layout-shift": { value: 0.05, unit: "unitless" },
        "total-blocking-time": { value: 900, unit: "millisecond" },
        "first-contentful-paint": { value: 3100, unit: "millisecond" },
        "speed-index": { value: 5100, unit: "millisecond" },
      }),
    });
    const runDir = seedRun(tmp, file);
    expect(runScript(runDir).status).toBe(0);
    const ranked = readRanked(runDir) as { urls: { lab: { mobile: { metrics: Record<string, RankedMetric>; score: number; opportunities: unknown[] } } }[] };
    const metrics = ranked.urls[0]!.lab.mobile.metrics;
    expect(metrics["largest-contentful-paint"]).toMatchObject({ band: "poor", source: "lab" });
    expect(metrics["cumulative-layout-shift"]).toMatchObject({ band: "good", source: "lab" });
    for (const id of ["total-blocking-time", "first-contentful-paint", "speed-index"]) {
      expect(metrics[id]!.band).toBeUndefined();
      expect(metrics[id]!.source).toBeUndefined();
    }
    // No INP band in lab: Lighthouse does not measure it, so no band is emitted.
    for (const [id, metric] of Object.entries(metrics)) {
      if (id === "interaction-to-next-paint" || id === "interaction_to_next_paint") {
        throw new Error(`unexpected lab INP metric ${id}`);
      }
      void metric;
    }
    expect(ranked.urls[0]!.lab.mobile.score).toBe(0.5);
    rmSync(tmp, { recursive: true, force: true });
  });

  test("unmeasured slots keep their status and gain no band", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-"));
    const file = minimalFile({
      fieldPhone: { status: "quota_exhausted", reason: "429" },
      labDesktop: { status: "api_error", status_code: 500 },
    });
    const runDir = seedRun(tmp, file);
    expect(runScript(runDir).status).toBe(0);
    const ranked = readRanked(runDir) as {
      urls: { field: { PHONE: { status: string; band?: unknown } }; lab: { desktop: { status: string; band?: unknown } } }[];
    };
    expect(ranked.urls[0]!.field.PHONE.status).toBe("quota_exhausted");
    expect(ranked.urls[0]!.field.PHONE.band).toBeUndefined();
    expect(ranked.urls[0]!.lab.desktop.status).toBe("api_error");
    expect(ranked.urls[0]!.lab.desktop.band).toBeUndefined();
    rmSync(tmp, { recursive: true, force: true });
  });
});

describe("rank-pagespeed lcp sample spread", () => {
  // A lab sample slot in pagespeed-samples.json shape: attempts carry measured
  // slots, spread carries the counted low/high per metric. Synthetic data,
  // never derived from the implementation under test.
  const labSampleSlot = (
    attempts: Array<{ lcp: number; counted?: boolean; opportunities?: unknown[] }>,
  ): Record<string, unknown> => {
    const countedLcps = attempts.filter((a) => a.counted ?? true).map((a) => a.lcp);
    return {
      open: false,
      attempts: attempts.map((a) => ({
        slot: {
          status: "measured",
          score: 0.5,
          metrics: {
            "largest-contentful-paint": { value: a.lcp, unit: "millisecond" },
            "cumulative-layout-shift": { value: 0.05, unit: "unitless" },
            "total-blocking-time": { value: 100, unit: "millisecond" },
            "first-contentful-paint": { value: 600, unit: "millisecond" },
            "speed-index": { value: 1200, unit: "millisecond" },
          },
          opportunities: a.opportunities ?? [],
          run_warnings: [],
          lighthouse_version: "13.5.0",
        },
        fetch_time: null,
        counted: a.counted ?? true,
      })),
      spread: {
        "largest-contentful-paint": { low: Math.min(...countedLcps), high: Math.max(...countedLcps) },
      },
    };
  };

  const seedRunWithSamples = (dir: string, pagespeed: unknown, samples: unknown): string => {
    const runDir = seedRun(dir, pagespeed);
    writeFileSync(join(runDir, "pagespeed-samples.json"), JSON.stringify(samples, null, 2), "utf8");
    return runDir;
  };

  test("a two-band LCP spread carries low, high, their bands and the highest-LCP counted sample's opportunities", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-spread-"));
    const medianOpportunities = [
      { id: "render-blocking-insight", savings_ms: 900 },
      { id: "cache-insight", savings_ms: 300, urls: ["https://www.googletagmanager.com/gtm.js"] },
    ];
    const slowestOpportunities = [
      { id: "render-blocking-insight", savings_ms: 1500 },
      {
        id: "cache-insight",
        savings_ms: 1050,
        urls: ["https://www.googletagmanager.com/gtm.js", "https://connect.facebook.net/en_US/fbevents.js"],
      },
    ];
    const file = minimalFile({
      labMobile: {
        ...labMeasured({ "largest-contentful-paint": { value: 4200, unit: "millisecond" } }),
        opportunities: medianOpportunities,
      },
    });
    // Counted LCPs 2400/4200/4800: low good, high poor, two different bands.
    // The 9000 ms attempt is uncounted (a duplicate-fetchTime extra in a real
    // run) and must never feed the slowest pick; its opportunities carry a
    // marker id no correct implementation copies.
    const runDir = seedRunWithSamples(tmp, file, {
      lab: {
        "https://example.com/": {
          mobile: labSampleSlot([
            { lcp: 2400, opportunities: medianOpportunities },
            { lcp: 4200, opportunities: medianOpportunities },
            { lcp: 4800, opportunities: slowestOpportunities },
            {
              lcp: 9000,
              counted: false,
              opportunities: [{ id: "uses-mobile-snapshot", savings_ms: 5000, urls: ["https://example.com/never-carried.js"] }],
            },
          ]),
        },
      },
    });
    const { status, stderr } = runScript(runDir);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const ranked = readRanked(runDir) as { urls: { lab: { mobile: Record<string, unknown>; desktop: Record<string, unknown> } }[] };
    const mobile = ranked.urls[0]!.lab.mobile;
    expect(mobile["lcp_spread"]).toEqual({ low: 2400, low_band: "good", high: 4800, high_band: "poor" });
    expect(mobile["slowest_sample_opportunities"]).toEqual(slowestOpportunities);
    // The slot's own (median) opportunities are untouched, and the slot's
    // desktop lab slot without any samples entry gains nothing.
    expect(mobile["opportunities"]).toEqual(medianOpportunities);
    expect(ranked.urls[0]!.lab.desktop["lcp_spread"]).toBeUndefined();
    expect(ranked.urls[0]!.lab.desktop["slowest_sample_opportunities"]).toBeUndefined();
    rmSync(tmp, { recursive: true, force: true });
  });

  test("a one-band LCP spread carries low, high and their shared band with no slow-sample opportunities", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-spread-"));
    // Url-less opportunities stand in for samples collected before the collect
    // urls field existed: ranking must not depend on the new collect field.
    const oldShapeOpportunities = [{ id: "render-blocking-insight", savings_ms: 400 }];
    const file = minimalFile({
      labMobile: {
        ...labMeasured({ "largest-contentful-paint": { value: 1600, unit: "millisecond" } }),
        opportunities: oldShapeOpportunities,
      },
    });
    const runDir = seedRunWithSamples(tmp, file, {
      lab: {
        "https://example.com/": {
          mobile: labSampleSlot([
            { lcp: 1100, opportunities: oldShapeOpportunities },
            { lcp: 1600, opportunities: oldShapeOpportunities },
            { lcp: 2300, opportunities: oldShapeOpportunities },
          ]),
        },
      },
    });
    const { status, stderr } = runScript(runDir);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const ranked = readRanked(runDir) as { urls: { lab: { mobile: Record<string, unknown> } }[] };
    const mobile = ranked.urls[0]!.lab.mobile;
    expect(mobile["lcp_spread"]).toEqual({ low: 1100, low_band: "good", high: 2300, high_band: "good" });
    expect(mobile["slowest_sample_opportunities"]).toBeUndefined();
    rmSync(tmp, { recursive: true, force: true });
  });

  test("a run folder without pagespeed-samples.json ranks unchanged with no lcp_spread fields", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-nosamples-"));
    const runDir = join(tmp, "recorded");
    spawnSync("cp", ["-r", RECORDED_RUN, runDir]);
    expect(existsSync(join(runDir, "pagespeed-samples.json"))).toBe(false);
    const { status, stderr } = runScript(runDir);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const ranked = readRanked(runDir) as {
      urls: { lab: Record<string, Record<string, unknown>>; field: Record<string, Record<string, unknown>> }[];
    };
    let measuredSlots = 0;
    for (const entry of ranked.urls) {
      for (const slots of [entry.lab, entry.field]) {
        for (const slot of Object.values(slots)) {
          expect(slot["lcp_spread"]).toBeUndefined();
          expect(slot["slowest_sample_opportunities"]).toBeUndefined();
          if (slot["status"] === "measured") measuredSlots += 1;
        }
      }
    }
    // The fixture's measured slots really ranked: absence of the new fields is
    // not a side effect of an empty run.
    expect(measuredSlots).toBeGreaterThan(0);
    rmSync(tmp, { recursive: true, force: true });
  });

  test("an api_error slot keeps its status and carries the counted samples' spread and slowest opportunities", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-apierr-"));
    // Realistic source: a PSI call failing after retries writes api_error to
    // the main slot while earlier counted samples stay in the sidecar (the
    // collect test 'page_error attempts count while api_error and retried
    // calls are not attempts' covers that collector state).
    const slowestOpportunities = [
      {
        id: "cache-insight",
        savings_ms: 1050,
        urls: ["https://www.googletagmanager.com/gtm.js", "https://connect.facebook.net/en_US/fbevents.js"],
      },
    ];
    const file = minimalFile({
      labMobile: { status: "api_error", reason: "upstream 500 after retries" },
    });
    const runDir = seedRunWithSamples(tmp, file, {
      lab: {
        "https://example.com/": {
          mobile: labSampleSlot([
            { lcp: 2400 },
            { lcp: 4800, opportunities: slowestOpportunities },
          ]),
        },
      },
    });
    const { status, stderr } = runScript(runDir);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const ranked = readRanked(runDir) as { urls: { lab: { mobile: Record<string, unknown> } }[] };
    const mobile = ranked.urls[0]!.lab.mobile;
    // The slot's own status and content are preserved untouched.
    expect(mobile["status"]).toBe("api_error");
    expect(mobile["reason"]).toBe("upstream 500 after retries");
    // The counted spread ranks anyway: low 2400 good, high 4800 poor, two
    // different bands, so the slowest counted sample's opportunities ride.
    expect(mobile["lcp_spread"]).toEqual({ low: 2400, low_band: "good", high: 4800, high_band: "poor" });
    expect(mobile["slowest_sample_opportunities"]).toEqual(slowestOpportunities);
    rmSync(tmp, { recursive: true, force: true });
  });
});

describe("rank-pagespeed file mechanics", () => {
  test("passes through every collected field untouched and stamps rules", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-"));
    const file = minimalFile({
      labMobile: labMeasured({
        "largest-contentful-paint": { value: 4200, unit: "millisecond" },
        "cumulative-layout-shift": { value: 0.05, unit: "unitless" },
      }),
      fieldPhone: fieldMeasured({ largest_contentful_paint: { p75: 2300 } }),
    });
    (file.urls[0]!.lab.mobile as { opportunities: unknown[] }).opportunities = [{ id: "unused-javascript", savings_ms: 1050 }];
    (file.urls[0]!.lab.mobile as { run_warnings: string[] }).run_warnings = ["lighthouse warning x"];
    (file.urls[0]!.field.PHONE as { fetch_time: string }).fetch_time = "2026-10-13T00:00:30Z";
    const runDir = seedRun(tmp, file);
    expect(runScript(runDir).status).toBe(0);
    const ranked = readRanked(runDir) as Record<string, unknown> & { rules: { source: string[]; checked: string } };
    for (const key of Object.keys(file)) {
      if (key === "urls") continue;
      expect(ranked[key]).toEqual(file[key as keyof typeof file]);
    }
    const urlIn = file.urls[0]!;
    const urlOut = (ranked.urls as typeof file.urls)[0]!;
    expect(urlOut.lab.mobile).toMatchObject({ score: 0.5, opportunities: [{ id: "unused-javascript", savings_ms: 1050 }], run_warnings: ["lighthouse warning x"], lighthouse_version: "13.5.0" });
    expect(urlOut.field.PHONE).toMatchObject({ fetch_time: "2026-10-13T00:00:30Z", status: "measured" });
    expect((urlOut.field.PHONE as { collection_period: unknown }).collection_period).toEqual((urlIn.field.PHONE as { collection_period: unknown }).collection_period);
    expect(ranked.rules.checked).toBe("2026-10-13");
    expect(ranked.rules.source.length).toBe(3);
    // No severity in the file; no leftover temp artifacts.
    expect(JSON.stringify(ranked)).not.toMatch(/severity/);
    const leftovers = spawnSync("ls", ["-A", runDir], { encoding: "utf8" }).stdout.trim().split("\n").filter((n) => n.endsWith(".tmp"));
    expect(leftovers).toEqual([]);
    rmSync(tmp, { recursive: true, force: true });
  });

  test("a measured lab slot's lcp_diagnosis reaches pagespeed-ranked.json untouched, and files without the key still rank", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-"));
    const file = minimalFile({
      labMobile: {
        ...labMeasured({ "largest-contentful-paint": { value: 4200, unit: "millisecond" } }),
        lcp_diagnosis: {
          element: { selector: "section.hero > h1", snippet: "<h1>", node_label: "Hero heading" },
          subparts: [{ subpart: "elementRenderDelay", duration_ms: 1326.571 }],
        },
      },
      labDesktop: {
        ...labMeasured({ "largest-contentful-paint": { value: 1200, unit: "millisecond" } }),
        lcp_diagnosis: null,
      },
    });
    const runDir = seedRun(tmp, file);
    expect(runScript(runDir).status).toBe(0);
    const ranked = readRanked(runDir) as {
      urls: { lab: { mobile: { lcp_diagnosis?: unknown }; desktop: { lcp_diagnosis?: unknown } } }[];
    };
    expect(ranked.urls[0]!.lab.mobile.lcp_diagnosis).toEqual({
      element: { selector: "section.hero > h1", snippet: "<h1>", node_label: "Hero heading" },
      subparts: [{ subpart: "elementRenderDelay", duration_ms: 1326.571 }],
    });
    expect(ranked.urls[0]!.lab.desktop.lcp_diagnosis).toBeNull();
    rmSync(tmp, { recursive: true, force: true });

    // The committed recorded-run/pagespeed.json predates the key and must rank as is.
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-old-"));
    const oldRun = join(tmp, "recorded");
    spawnSync("cp", ["-r", RECORDED_RUN, oldRun]);
    const old = runScript(oldRun);
    expect(old.stderr).toBe("");
    expect(old.status).toBe(0);
    const oldRanked = readRanked(oldRun) as {
      urls: { lab: Record<string, { status: string; lcp_diagnosis?: unknown }> }[];
    };
    for (const entry of oldRanked.urls) {
      for (const slot of Object.values(entry.lab)) {
        expect(slot.lcp_diagnosis).toBeUndefined();
      }
    }
    rmSync(tmp, { recursive: true, force: true });
  });

  test("exits non-zero on a missing or malformed pagespeed.json", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-"));
    const missing = runScript(join(tmp, "nope"));
    expect(missing.status).not.toBe(0);
    const badDir = join(tmp, "bad");
    spawnSync("mkdir", ["-p", badDir]);
    writeFileSync(join(badDir, "pagespeed.json"), "not json", "utf8");
    const bad = runScript(badDir);
    expect(bad.status).not.toBe(0);
    expect(badDir).toContain("bad");
    rmSync(tmp, { recursive: true, force: true });
  });
});

describe("recorded-run fixture", () => {
  test("every measured value gets the band its number gives under the rule file", () => {
    tmp = mkdtempSync(join(tmpdir(), "rank-ps-"));
    const runDir = join(tmp, "recorded");
    spawnSync("cp", ["-r", RECORDED_RUN, runDir]);
    const { status, stderr } = runScript(runDir);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    const ranked = readRanked(runDir) as {
      urls: {
        url: string;
        lab: Record<string, { status: string; metrics?: Record<string, RankedMetric> }>;
        field: Record<string, { status: string; metrics?: Record<string, RankedMetric> }>;
      }[];
      origin_field: Record<string, Record<string, { status: string; metrics?: Record<string, RankedMetric> }>>;
    };
    let bandedField = 0;
    let bandedLab = 0;
    for (const entry of ranked.urls) {
      for (const slot of Object.values(entry.lab)) {
        if (slot.status !== "measured") continue;
        for (const [id, metric] of Object.entries(slot.metrics ?? {})) {
          const bandMetric = LAB_IDS[id];
          if (bandMetric === undefined) {
            expect(metric.band).toBeUndefined();
            continue;
          }
          expect(metric.band).toBe(expectedBand(bandMetric, metric.value!));
          expect(metric.source).toBe("lab");
          bandedLab += 1;
        }
      }
      for (const slot of Object.values(entry.field)) {
        if (slot.status !== "measured") continue;
        for (const [id, metric] of Object.entries(slot.metrics ?? {})) {
          const bandMetric = FIELD_IDS[id];
          if (bandMetric === undefined) continue;
          expect(metric.band).toBe(expectedBand(bandMetric, metric.p75!));
          expect(metric.source).toBe("field");
          bandedField += 1;
        }
      }
    }
    for (const slots of Object.values(ranked.origin_field)) {
      for (const slot of Object.values(slots)) {
        if (slot.status !== "measured") continue;
        for (const [id, metric] of Object.entries(slot.metrics ?? {})) {
          const bandMetric = FIELD_IDS[id];
          if (bandMetric === undefined) continue;
          expect(metric.band).toBe(expectedBand(bandMetric, metric.p75!));
          expect(metric.source).toBe("field, site-wide");
          bandedField += 1;
        }
      }
    }
    // The recorded fixture has 27 measured lab slots and no measured field slots.
    expect(bandedLab).toBeGreaterThan(0);
    expect(bandedField).toBe(0);
    rmSync(tmp, { recursive: true, force: true });
  });
});
