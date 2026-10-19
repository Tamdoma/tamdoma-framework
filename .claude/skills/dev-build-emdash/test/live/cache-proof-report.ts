/**
 * cache-proof-report.ts -- pure verdict/report logic for the cache-proof live
 * script, split out so the mapping from measured rows to done-criteria is
 * unit-testable without a deploy. No I/O.
 */

export type CacheClass = "hit" | "miss" | "stale" | "updating" | "other" | "absent";

export interface CacheRead {
  path: string;
  /** warm | edit | after | expired | refill | cold — free-form phase label. */
  phase: string;
  /** Raw cf-cache-status header value, or null when absent. */
  status: string | null;
  age: number | null;
  /** Whether the response body carried the edit's marker. */
  body_has_edit: boolean | null;
  /** HTTP status for redirects rows (301/404 expected). */
  http_status?: number;
  location?: string | null;
  at?: string;
}

export interface P1Row {
  edit: string;
  affected: string[];
  /** Seconds from the edit's completion to the first read showing it; null when the bound expired unobserved. */
  edit_visible_within_s: number | null;
  unaffected_check: string;
  unaffected_hit: boolean;
  unaffected_age_rising: boolean | null;
  reads: CacheRead[];
}

export interface P2Row {
  after: "purge" | "expiry";
  /** Ordered cf-cache-status values observed for the page after the event. */
  statuses: string[];
  note?: string;
}

export interface Measurement {
  family: string;
  phase: "cold" | "warm" | "expired";
  status: string | null;
  /** True marks a row reconstructed from code paths, never read live; c3 rejects it. */
  reconstructed?: boolean;
}

export interface Verdict {
  verdict: "pass" | "fail" | "measured";
  failing_edits: string[];
  stale_pages?: string[];
}

export interface CriterionResult {
  status: "pass" | "fail";
  [key: string]: unknown;
}

export interface Criteria {
  c1: CriterionResult;
  c2: CriterionResult;
  c3: CriterionResult;
  c4: CriterionResult;
}

export interface Report {
  worker_name: string;
  started_at?: string;
  finished_at?: string | null;
  p1: P1Row[];
  p2: P2Row[];
  status_mix: Measurement[];
  verdicts: Record<string, Verdict>;
  criteria?: Criteria;
  cleanup: unknown[];
  blockers: unknown[];
  [key: string]: unknown;
}

export const CONTROL_PATH = "/cache-control";

export const P1_EDITS: readonly string[] = [
  "save",
  "create",
  "publish",
  "delete",
  "slug_change",
  "menu",
  "settings",
  "offer_save",
  "scheduled",
  "redirect_create",
  "redirect_change",
  "redirect_delete",
];

const KNOWN: Record<string, CacheClass> = {
  hit: "hit",
  miss: "miss",
  stale: "stale",
  updating: "updating",
};

export const classifyStatus = (status: string | null): CacheClass => {
  if (status === null) return "absent";
  return KNOWN[status.toLowerCase()] ?? "other";
};

/**
 * CMS routes share menu and settings dependencies. A redirect that serves
 * an old cached response after a write fails even if expiry makes it visible.
 */
export const computeVerdicts = (families: string[], rows: P1Row[]): Record<string, Verdict> => {
  const verdicts: Record<string, Verdict> = {};
  const redirectPaths: Set<string> = new Set(rows.filter((row) => row.edit.startsWith("redirect_")).flatMap((row) => row.affected));
  for (const family of families) {
    if (family === CONTROL_PATH) continue;
    const touching: P1Row[] = rows.filter((row) => row.affected.includes(family) ||
      (!redirectPaths.has(family) && ["menu", "settings", "slug_change"].includes(row.edit)));
    const failedRows: P1Row[] = touching.filter((row) => row.edit_visible_within_s === null ||
      (row.edit.startsWith("redirect_") && row.reads.some((read) => read.phase === "after" &&
        read.body_has_edit === false && ["HIT", "STALE", "UPDATING"].includes(read.status ?? ""))));
    const failing: string[] = failedRows.map((row) => row.edit);
    const stalePages: string[] = failedRows.flatMap((row) => row.reads
      .filter((read) => read.path === family && read.phase === "after" && read.body_has_edit === false)
      .map((read) => read.path));
    verdicts[family] = {
      verdict: failing.length === 0 ? "pass" : "fail",
      failing_edits: failing,
      ...(stalePages.length > 0 ? { stale_pages: [...new Set(stalePages)] } : {}),
    };
  }
  return verdicts;
};

/** Edits whose page must become visible through purge for criterion 1. Redirect-change/delete and menu edits are measured and named as gaps when stale; they never fail c1. */
const REQUIRED_VISIBLE: ReadonlySet<string> = new Set([
  "save",
  "create",
  "publish",
  "scheduled",
  "offer_save",
  "settings",
  "delete",
  "redirect_create",
]);

export const proveCriteria = (input: {
  p1: P1Row[];
  p2: P2Row[];
  measurements: Measurement[];
  verdicts: Record<string, Verdict>;
  phases?: readonly ["cold", "warm", "expired"];
  /** The route families the proof must cover; missing ones fail c3. Defaults to the measured set. */
  expected_families?: string[];
  control_family?: string;
}): Criteria => {
  const phases = input.phases ?? (["cold", "warm", "expired"] as const);
  const presentEdits = new Set(input.p1.map((row) => row.edit));
  const missingEdits = P1_EDITS.filter((edit) => !presentEdits.has(edit));
  const staleRows = input.p1.filter((row) => row.edit_visible_within_s === null);
  const missingVisible = staleRows.map((row) => row.edit);
  const requiredStale = staleRows.filter((row) => REQUIRED_VISIBLE.has(row.edit)).map((row) => row.edit);
  const unaffectedFailures: string[] = input.p1
    .filter((row) => !row.unaffected_hit || row.unaffected_age_rising !== true)
    .map((row) => row.edit + ":" + row.unaffected_check);

  const c1: CriterionResult = {
    status: missingEdits.length === 0 && requiredStale.length === 0 && unaffectedFailures.length === 0 ? "pass" : "fail",
    missing_edits: missingEdits,
    required_edits_without_visible_bound: requiredStale,
    stale_edits: missingVisible,
    unaffected_failures: unaffectedFailures,
  };

  const purgeRow = input.p2.find((row) => row.after === "purge");
  const expiryRow = input.p2.find((row) => row.after === "expiry");
  const allStatuses = input.p2.flatMap((row) => row.statuses).map((s) => classifyStatus(s));
  const observedStaleOrUpdating = allStatuses.includes("stale") || allStatuses.includes("updating");
  const missingRefills: string[] = ["purge", "expiry"].filter((after) => !input.p2.some((row) =>
    row.after === after && row.statuses.length > 1 && classifyStatus(row.statuses.at(-1) ?? null) === "hit"));
  const c2: CriterionResult = {
    status: missingRefills.length === 0 ? "pass" : "fail",
    missing_refills: missingRefills,
    observed_stale_or_updating: observedStaleOrUpdating,
    purge_statuses: purgeRow?.statuses ?? null,
    expiry_statuses: expiryRow?.statuses ?? null,
  };

  const byFamily = new Map<string, Set<string>>();
  for (const m of input.measurements) {
    const set = byFamily.get(m.family) ?? new Set<string>();
    set.add(m.phase);
    byFamily.set(m.family, set);
  }
  const incompleteFamilies = [...byFamily.keys()].filter((family) => phases.some((phase) => !byFamily.get(family)?.has(phase)));
  const expectedFamilies: string[] = input.expected_families ?? [...byFamily.keys()];
  const missingFamilies: string[] = expectedFamilies.filter((family) => !byFamily.has(family));
  const incompleteExpected = expectedFamilies.filter((family) => byFamily.has(family) && phases.some((phase) => !byFamily.get(family)?.has(phase)));
  const reconstructedFamilies = [
    ...new Set(input.measurements.filter((m) => m.reconstructed === true).map((m) => m.family)),
  ];
  const c3: CriterionResult = {
    status: byFamily.size > 0 && missingFamilies.length === 0 && incompleteExpected.length === 0 && reconstructedFamilies.length === 0 ? "pass" : "fail",
    incomplete_families: [...new Set([...incompleteFamilies, ...incompleteExpected])],
    missing_families: missingFamilies,
    reconstructed_families: reconstructedFamilies,
  };

  const missingVerdicts = Object.keys(input.verdicts).length === 0 ? ["<none recorded>"] : [];
  const gaps = Object.entries(input.verdicts)
    .filter(([, verdict]) => verdict.verdict === "fail")
    .map(([family, verdict]) => ({ family, failing_edits: verdict.failing_edits }));
  const c4: CriterionResult = {
    status: missingVerdicts.length === 0 ? "pass" : "fail",
    missing_verdicts: missingVerdicts,
    recorded_gaps: gaps.map((gap) => gap.family + ": " + gap.failing_edits.join(",")),
  };

  return { c1, c2, c3, c4 };
};

export const assembleReport = (input: {
  worker_name: string;
  started_at?: string;
  finished_at?: string | null;
  p1: P1Row[];
  p2: P2Row[];
  measurements: Measurement[];
  verdicts: Record<string, Verdict>;
  cleanup: unknown[];
  blockers: unknown[];
  [key: string]: unknown;
}): Report => ({
  ...input,
  p1: input.p1,
  p2: input.p2,
  status_mix: input.measurements,
  verdicts: input.verdicts,
  cleanup: input.cleanup,
  blockers: input.blockers,
});
