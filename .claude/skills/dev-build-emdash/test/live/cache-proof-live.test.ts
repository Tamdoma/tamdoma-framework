import { describe, expect, test } from "bun:test";
import {
  assembleReport,
  classifyStatus,
  computeVerdicts,
  P1_EDITS,
  proveCriteria,
  type Measurement,
  type P1Row,
  type P2Row,
} from "./cache-proof-report";

const row = (patch: Partial<P1Row>): P1Row => ({
  edit: "save",
  affected: ["/about"],
  edit_visible_within_s: 2,
  unaffected_check: "/cache-control",
  unaffected_hit: true,
  unaffected_age_rising: true,
  reads: [
    { path: "/about", phase: "warm", status: "HIT", age: 4, body_has_edit: false },
    { path: "/about", phase: "after", status: "MISS", age: null, body_has_edit: true },
  ],
  ...patch,
});

const freshRow = row({});

describe("classifyStatus", () => {
  test("maps the observed cf-cache-status values, tolerating case and unknown codes", () => {
    expect(classifyStatus("HIT")).toBe("hit");
    expect(classifyStatus("hit")).toBe("hit");
    expect(classifyStatus("MISS")).toBe("miss");
    expect(classifyStatus("STALE")).toBe("stale");
    expect(classifyStatus("UPDATING")).toBe("updating");
    expect(classifyStatus("REVALIDATED")).toBe("other");
    expect(classifyStatus("DYNAMIC")).toBe("other");
    expect(classifyStatus(null)).toBe("absent");
  });
});

describe("computeVerdicts", () => {
  test("run-2 menu staleness blocks shared CMS dependencies and redirect expiry does not prove purge", () => {
    const rows: P1Row[] = [
      row({ edit: "menu", affected: ["/", "/locations/north-town"], edit_visible_within_s: null, reads: [
        { path: "/", phase: "after", status: "HIT", age: 121, body_has_edit: false },
      ] }),
      row({ edit: "redirect_delete", affected: ["/cp-redirect"], edit_visible_within_s: 309.806, reads: [
        { path: "/cp-redirect", phase: "after", status: "HIT", age: 304, body_has_edit: false, http_status: 301 },
        { path: "/cp-redirect", phase: "after", status: "BYPASS", age: null, body_has_edit: true, http_status: 404 },
      ] }),
    ];
    const verdicts: Record<string, import("./cache-proof-report").Verdict> = computeVerdicts(
      ["/", "/about", "/spring-sale", "/spring-sale/v/alt", "/cp-redirect", "/cache-control"], rows,
    );
    expect(verdicts["/about"].failing_edits).toEqual(["menu"]);
    expect(verdicts["/spring-sale"].verdict).toBe("fail");
    expect(verdicts["/spring-sale/v/alt"].verdict).toBe("fail");
    expect(verdicts["/about"].stale_pages).toBeUndefined();
    expect(verdicts["/cp-redirect"].failing_edits).toEqual(["redirect_delete"]);
    expect(verdicts["/cp-redirect"].stale_pages).toEqual(["/cp-redirect"]);
    expect(verdicts["/cache-control"]).toBeUndefined();
  });

  test("a route family passes only when every row touching its dependency set shows the edit", () => {
    const rows: P1Row[] = [
      freshRow,
      row({ edit: "settings", affected: ["/about", "/", "/cache-control-family"], edit_visible_within_s: 1 }),
    ];
    const verdicts = computeVerdicts(["/about", "/"], rows);
    expect(verdicts["/about"].verdict).toBe("pass");
    expect(verdicts["/about"].failing_edits).toEqual([]);
    expect(verdicts["/"].verdict).toBe("pass");
  });

  test("one stale row fails the family and names the edit", () => {
    const staleRow = row({ edit: "menu", edit_visible_within_s: null, reads: [{ path: "/about", phase: "after", status: "HIT", age: 40, body_has_edit: false }] });
    const verdicts = computeVerdicts(["/about"], [freshRow, staleRow]);
    expect(verdicts["/about"].verdict).toBe("fail");
    expect(verdicts["/about"].failing_edits).toEqual(["menu"]);
  });

  test("the control route carries no verdict", () => {
    const verdicts = computeVerdicts(["/cache-control"], [freshRow]);
    expect(verdicts["/cache-control"]).toBeUndefined();
  });
});

describe("proveCriteria", () => {
  test("run-2 MISS and UPDATING pairs do not prove completed refill", () => {
    const p2: P2Row[] = [
      { after: "purge", statuses: ["MISS"] },
      { after: "expiry", statuses: ["UPDATING", "UPDATING"] },
    ];
    const criteria: import("./cache-proof-report").Criteria = proveCriteria({
      p1: [], p2, measurements: [], verdicts: {},
    });
    expect(criteria.c2.status).toBe("fail");
    expect(criteria.c2.missing_refills).toEqual(["purge", "expiry"]);
  });

  test("run-2 scheduled age reset and unmeasured create ages cannot pass the unaffected criterion", () => {
    const rows: P1Row[] = P1_EDITS.map((edit) => row({
      edit,
      unaffected_age_rising: edit === "scheduled" ? false : edit === "create" || edit === "publish" ? null : true,
    }));
    const criteria: import("./cache-proof-report").Criteria = proveCriteria({
      p1: rows, p2: [], measurements: [], verdicts: {},
    });
    expect(criteria.c1.status).toBe("fail");
    expect(criteria.c1.unaffected_failures).toEqual([
      "create:/cache-control", "publish:/cache-control", "scheduled:/cache-control",
    ]);
  });

  const goodMeasurements: Measurement[] = [
    { family: "about", phase: "cold", status: "MISS" },
    { family: "about", phase: "warm", status: "HIT" },
    { family: "about", phase: "expired", status: "STALE" },
  ];
  const goodP2: P2Row[] = [
    { after: "purge", statuses: ["MISS", "HIT"] },
    { after: "expiry", statuses: ["STALE", "HIT"] },
  ];

  test("criterion 1 needs every P1 edit type with the edit visible and the unaffected check holding", () => {
    const edits = ["save", "create", "publish", "delete", "slug_change", "menu", "settings", "offer_save", "scheduled", "redirect_create", "redirect_change", "redirect_delete"];
    const rows: P1Row[] = edits.map((edit) => row({ edit }));
    const result = proveCriteria({ p1: rows, p2: goodP2, measurements: goodMeasurements, verdicts: { "/about": { verdict: "pass", failing_edits: [] } } });
    expect(result.c1.status).toBe("pass");
    expect(result.c2.status).toBe("pass");
    expect(result.c3.status).toBe("pass");
    expect(result.c4.status).toBe("pass");
  });

  test("a missing edit type fails criterion 1", () => {
    const result = proveCriteria({ p1: [freshRow], p2: goodP2, measurements: goodMeasurements, verdicts: {} });
    expect(result.c1.status).toBe("fail");
    expect(result.c1.missing_edits).toContain("delete");
  });

  test("an unaffected check that dropped HIT fails criterion 1", () => {
    const result = proveCriteria({ p1: [row({ edit: "save", unaffected_hit: false })], p2: goodP2, measurements: goodMeasurements, verdicts: {} });
    expect(result.c1.status).toBe("fail");
    expect(result.c1.unaffected_failures).toEqual(["save:/cache-control"]);
  });

  test("a required edit without a visible bound fails criterion 1; a gap edit does not", () => {
    const edits = ["save", "create", "publish", "delete", "slug_change", "menu", "settings", "offer_save", "scheduled", "redirect_create", "redirect_change", "redirect_delete"];
    const allVisible: P1Row[] = edits.map((edit) => row({ edit }));
    const staleMenu = allVisible.map((r) => (r.edit === "menu" ? row({ edit: "menu", edit_visible_within_s: null }) : r));
    const passResult = proveCriteria({ p1: staleMenu, p2: goodP2, measurements: goodMeasurements, verdicts: { "/": { verdict: "fail", failing_edits: ["menu"], stale_pages: ["/"] } } });
    expect(passResult.c1.status).toBe("pass");
    expect(passResult.c1.stale_edits).toEqual(["menu"]);
    const staleSave = allVisible.map((r) => (r.edit === "save" ? row({ edit: "save", edit_visible_within_s: null }) : r));
    const failResult = proveCriteria({ p1: staleSave, p2: goodP2, measurements: goodMeasurements, verdicts: {} });
    expect(failResult.c1.status).toBe("fail");
    expect(failResult.c1.required_edits_without_visible_bound).toEqual(["save"]);
  });

  test("criterion 2 records the observation even when no STALE or UPDATING appears", () => {
    const absentP2: P2Row[] = [
      { after: "purge", statuses: ["MISS", "HIT"] },
      { after: "expiry", statuses: ["MISS", "HIT"] },
    ];
    const result = proveCriteria({ p1: [], p2: absentP2, measurements: [], verdicts: {} });
    expect(result.c2.status).toBe("pass");
    expect(result.c2.observed_stale_or_updating).toBe(false);
  });

  test("criterion 4 passes with verdicts recorded, including a failing family named as a gap", () => {
    const result = proveCriteria({
      p1: [],
      p2: [],
      measurements: [],
      verdicts: { "/about": { verdict: "fail", failing_edits: ["redirect_delete"] }, "/": { verdict: "pass", failing_edits: [] } },
    });
    expect(result.c4.status).toBe("pass");
    expect(result.c4.recorded_gaps).toEqual(["/about: redirect_delete"]);
  });

  test("criterion 3 fails when an expected family is missing, incomplete, or reconstructed", () => {
    const complete: Measurement[] = [
      { family: "/", phase: "cold", status: "MISS" },
      { family: "/", phase: "warm", status: "HIT" },
      { family: "/", phase: "expired", status: "UPDATING" },
      { family: "/about", phase: "cold", status: "MISS" },
      { family: "/about", phase: "warm", status: "HIT" },
      { family: "/about", phase: "expired", status: "HIT" },
    ];
    const input = { p1: [], p2: [], verdicts: {} };
    const full = proveCriteria({ ...input, measurements: complete, expected_families: ["/", "/about"] });
    expect(full.c3.status).toBe("pass");
    const missing = proveCriteria({ ...input, measurements: complete.slice(0, 3), expected_families: ["/", "/about"] });
    expect(missing.c3.status).toBe("fail");
    expect(missing.c3.missing_families).toEqual(["/about"]);
    const incomplete = proveCriteria({ ...input, measurements: complete.slice(0, 3).concat(complete.slice(3, 5)), expected_families: ["/", "/about"] });
    expect(incomplete.c3.status).toBe("fail");
    expect(incomplete.c3.incomplete_families).toEqual(["/about"]);
    const reconstructed = proveCriteria({ ...input, measurements: complete.slice(0, 5).concat([{ family: "/about", phase: "expired", status: null, reconstructed: true }]), expected_families: ["/", "/about"] });
    expect(reconstructed.c3.status).toBe("fail");
    expect(reconstructed.c3.reconstructed_families).toEqual(["/about"]);
  });

  test("criterion 4 fails when no verdicts were recorded", () => {
    const result = proveCriteria({ p1: [], p2: [], measurements: [], verdicts: {} });
    expect(result.c4.status).toBe("fail");
  });
});

describe("assembleReport", () => {
  test("the report keeps every P1 row, the P2 rows and the status mix verbatim", () => {
    const report = assembleReport({
      worker_name: "probe-20260101-cache-proof-1",
      p1: [freshRow],
      p2: [{ after: "purge", statuses: ["MISS"] }],
      measurements: [{ family: "home", phase: "warm", status: "HIT" }],
      verdicts: {},
      cleanup: [],
      blockers: [],
    });
    expect(report.p1).toHaveLength(1);
    expect(report.p2[0]?.statuses).toEqual(["MISS"]);
    expect(report.status_mix).toEqual([{ family: "home", phase: "warm", status: "HIT" }]);
  });
});
