import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  P1Result,
  ReviewFinding,
  SiteReview,
} from "../../_shared/libraries/satellite-review-records";
import {
  loadVariantModuleTable,
  type VariantModuleTable,
} from "../../dev-render-satellite/scripts/variant-assignment";
import {
  measuredProfileFailures,
  measuredStateFailures,
  mergeReviewFindings,
  requireMenuOpenEvidence,
} from "../scripts/verify-rendered-review";

// satellite-review-pinned-modules: merge's pinned-map argument uses real
// frozen tables; fixture proposals pick ids out of those tables, never a
// hand-copied copy of another file's entries.
const TEST_TABLE_VERSION = "1.8.7";
const TEST_TABLE = loadVariantModuleTable(TEST_TABLE_VERSION);
const pinned = (siteIds: string[]): ReadonlyMap<string, { version: string; table: VariantModuleTable }> =>
  new Map(siteIds.map((siteId) => [siteId, { version: TEST_TABLE_VERSION, table: TEST_TABLE }]));

const review = (result: "pass" | "fail", findings: ReviewFinding[]): SiteReview => ({
  _schema_version: "1.0.0",
  site_id: "site-1",
  build_record_hash: "a".repeat(64),
  dist_tree_hash: "b".repeat(64),
  capture_manifest_hash: "c".repeat(64),
  review_session_id: "session-1",
  p1: [],
  p2: [],
  result,
  findings,
});

const reviewsWith = (findings: ReviewFinding[], result: "pass" | "fail" = "fail") =>
  new Map<string, { review: SiteReview }>([
    ["site-1", { review: review(result, findings) }],
  ]);

test("mergeReviewFindings halts PHOTO_REPAIR_REQUIRED naming site, photos path and entry on a photo finding", () => {
  const reviews = reviewsWith([
    {
      kind: "photo",
      photos_path: "site-1/06-images/photos.json",
      entry_index: 2,
      failure: "placement mix repeated on site-2",
    },
  ]);
  let thrown: unknown;
  try {
    mergeReviewFindings("net-1", ["site-1"], reviews, pinned(["site-1"]));
  } catch (error) {
    thrown = error;
  }
  expect((thrown as { code?: string })?.code).toBe("PHOTO_REPAIR_REQUIRED");
  expect((thrown as Error).message).toBe(
    "HALT: PHOTO_REPAIR_REQUIRED: site=site-1 photos=site-1/06-images/photos.json entry=2: placement mix repeated on site-2",
  );
});

test("mergeReviewFindings ignores photo findings on a passing review", () => {
  const reviews = reviewsWith(
    [
      {
        kind: "photo",
        photos_path: "site-1/06-images/photos.json",
        entry_index: 0,
        failure: "unreached",
      },
    ],
    "pass",
  );
  expect(mergeReviewFindings("net-1", ["site-1"], reviews, pinned(["site-1"]))).toEqual([]);
});

test("requireMenuOpenEvidence halts REVIEW_MENU_EVIDENCE_MISSING naming the site", () => {
  let thrown: unknown;
  try {
    requireMenuOpenEvidence("site-9", review("pass", []));
  } catch (error) {
    thrown = error;
  }
  expect((thrown as { code?: string })?.code).toBe(
    "REVIEW_MENU_EVIDENCE_MISSING",
  );
  expect((thrown as Error).message).toBe(
    "HALT: REVIEW_MENU_EVIDENCE_MISSING: site=site-9: no menu-open P1 entry",
  );
});

test("requireMenuOpenEvidence accepts a menu-open P1 entry, fail included", () => {
  const menuOpen: P1Result[] = [
    {
      url_path: "/",
      width: 390,
      state: "menu-open",
      result: "fail",
      evidence: [
        { capture_path: "home-390-menu-open.png", selector: null, note: "last link covered" },
      ],
    },
  ];
  const reviewed = { ...review("fail", []), p1: menuOpen };
  expect(() => requireMenuOpenEvidence("site-9", reviewed)).not.toThrow();
});

// ---------------------------------------------------------------------------
// phone-chrome-fit (plan D9-D11): the rubric's measured state rules and the
// gate's cross-check are one rule definition. The case table is the shared
// verdict list both sides are held to.
// ---------------------------------------------------------------------------

const PASSING_MENU_OPEN = {
  open: true,
  controls: 2,
  last_link_visible: true,
  closes: { tap: { closed: true, focus_on_toggle: true } },
  js_off: { opens: true, closes: true },
};
const PASSING_PHONE_HEADER = {
  brand_clipped: false,
  brand_text: "A long business name",
  clip_ancestors: [],
  overflow_x_px: 0,
  toggle_visible: true,
};
const PASSING_DESKTOP_HEADER = { rows: 1, overflow_px: 0 };

const MEASURED_CASES: Array<{
  name: string;
  state: "menu-open" | "header";
  measured: Record<string, unknown>;
  failures: string[];
}> = [
  { name: "menu-open passes", state: "menu-open", measured: PASSING_MENU_OPEN, failures: [] },
  { name: "menu-open still open", state: "menu-open", measured: { ...PASSING_MENU_OPEN, open: false }, failures: ["open"] },
  { name: "menu-open no controls", state: "menu-open", measured: { ...PASSING_MENU_OPEN, controls: 0 }, failures: ["controls"] },
  { name: "menu-open last link hidden", state: "menu-open", measured: { ...PASSING_MENU_OPEN, last_link_visible: false }, failures: ["last_link_visible"] },
  { name: "menu-open tap did not close", state: "menu-open", measured: { ...PASSING_MENU_OPEN, closes: { tap: { closed: false, focus_on_toggle: true } } }, failures: ["closes.tap.closed"] },
  { name: "menu-open close dropped focus", state: "menu-open", measured: { ...PASSING_MENU_OPEN, closes: { tap: { closed: true, focus_on_toggle: false } } }, failures: ["closes.tap.focus_on_toggle"] },
  { name: "menu-open JS-off open failed", state: "menu-open", measured: { ...PASSING_MENU_OPEN, js_off: { opens: false, closes: true } }, failures: ["js_off.opens"] },
  { name: "menu-open JS-off close failed", state: "menu-open", measured: { ...PASSING_MENU_OPEN, js_off: { opens: true, closes: false } }, failures: ["js_off.closes"] },
  { name: "phone header passes", state: "header", measured: PASSING_PHONE_HEADER, failures: [] },
  { name: "phone header clips the brand", state: "header", measured: { ...PASSING_PHONE_HEADER, brand_clipped: true }, failures: ["brand_clipped"] },
  { name: "phone header overflows the page", state: "header", measured: { ...PASSING_PHONE_HEADER, overflow_x_px: 4 }, failures: ["overflow_x_px"] },
  { name: "phone header hides the toggle", state: "header", measured: { ...PASSING_PHONE_HEADER, toggle_visible: false }, failures: ["toggle_visible"] },
  { name: "desktop header passes", state: "header", measured: PASSING_DESKTOP_HEADER, failures: [] },
  { name: "desktop header two rows", state: "header", measured: { rows: 2, overflow_px: 0 }, failures: ["rows"] },
  { name: "desktop header overflow", state: "header", measured: { rows: 1, overflow_px: 9 }, failures: ["overflow_px"] },
  { name: "menu-open missing closes field", state: "menu-open", measured: { open: true, controls: 1, last_link_visible: true }, failures: ["closes"] },
  { name: "menu-open missing js_off field", state: "menu-open", measured: { ...PASSING_MENU_OPEN, js_off: undefined }, failures: ["js_off"] },
  { name: "phone header missing brand fields", state: "header", measured: { overflow_x_px: 0 }, failures: ["brand_clipped"] },
];

test("measuredStateFailures returns the rubric's failure per shared case", () => {
  for (const c of MEASURED_CASES) {
    const failures = measuredStateFailures(c.state, c.measured);
    for (const expected of c.failures) {
      expect(
        failures.some((failure) => failure.includes(expected)),
        c.name + ": expected a failure naming " + expected + " in " + JSON.stringify(failures),
      ).toBe(true);
    }
    if (c.failures.length === 0) {
      expect(failures, c.name + " must measure clean").toEqual([]);
    }
  }
});

test("the rubric names every field the cross-check judges", () => {
  const rubric = readFileSync(
    join(__dirname, "..", "..", "test-audit-design-impeccable", "subroutines", "phases", "rendered-satellite-review.md"),
    "utf8",
  );
  for (const token of [
    "menu-open",
    "header",
    "closes.tap.closed",
    "closes.tap.focus_on_toggle",
    "js_off.opens",
    "js_off.closes",
    "brand_clipped",
    "overflow_x_px",
    "toggle_visible",
    "rows",
    "overflow_px",
    "peer_capture_path",
    "design_profile",
  ]) {
    expect(rubric, "rubric must name " + token).toContain(token);
  }
});

// review-profile-teeth: the measured design-profile cross-check. profilePool
// null means the site's renderer ships no pool; a null design_profile on a
// profiled site means the capture predates the field ('missing').

const PROFILE = {
  heading_family: "'Fraunces', Georgia, serif",
  body_family: "'IBM Plex Sans', system-ui, sans-serif",
  spacing: "1.6rem",
  radius: "0.2rem",
};

test("measuredProfileFailures passes a matching measured block", () => {
  expect(measuredProfileFailures({ design_profile: { ...PROFILE } }, PROFILE)).toEqual([]);
});

test("measuredProfileFailures passes a stack with the same primary family and other fallbacks", () => {
  const block = { ...PROFILE, heading_family: "fraunces, serif", body_family: '"IBM Plex Sans", Arial' };
  expect(measuredProfileFailures({ design_profile: block }, PROFILE)).toEqual([]);
});

test("measuredProfileFailures reports 'missing' when the field is absent or null", () => {
  for (const measured of [{}, { design_profile: null }]) {
    const failures = measuredProfileFailures(measured, PROFILE);
    expect(failures.length).toBe(1);
    expect(failures[0]).toContain("missing");
  }
});

test.each(["heading_family", "body_family", "spacing", "radius"])(
  "measuredProfileFailures names the differing field %s",
  (field) => {
    const block = { ...PROFILE, [field]: "wrong" };
    const failures = measuredProfileFailures({ design_profile: block }, PROFILE);
    expect(failures.some((failure) => failure.includes(field))).toBe(true);
  },
);

test("measuredProfileFailures compares all four fields together", () => {
  const failures = measuredProfileFailures(
    { design_profile: { heading_family: "a", body_family: "b", spacing: "c", radius: "d" } },
    PROFILE,
  );
  expect(failures.length).toBe(4);
});

test("mergeReviewFindings passes an assignment finding's profile tuple through verbatim", () => {
  const profile = {
    peer: "site-2",
    page_kind: "home",
    region: "main" as const,
    capture_path: "site-1/08-review/capture/home-1440.png",
    peer_capture_path: "site-2/08-review/capture/home-1440.png",
  };
  const finding = {
    kind: "assignment" as const,
    slots: {},
    failure: "home identical to site-2",
    profile,
  };
  const repairs = mergeReviewFindings("net-1", ["site-1"], reviewsWith([finding]), pinned(["site-1"]));
  expect(repairs[0].items).toEqual([finding]);
});

test("mergeReviewFindings still merges assignment findings into one repair entry", () => {
  const assignments: Extract<ReviewFinding, { kind: "assignment" }>[] = [
    {
      kind: "assignment",
      slots: { hero: TEST_TABLE.hero[0] },
      failure: "chrome identical to site-2",
    },
    {
      kind: "assignment",
      slots: { footer: TEST_TABLE.footer[0] },
      failure: "footer identical to site-3",
    },
  ];
  const repairs = mergeReviewFindings(
    "net-1",
    ["site-1"],
    reviewsWith(assignments),
    pinned(["site-1"]),
  );
  expect(repairs).toEqual([
    {
      unit_id: "site-1",
      path: "site-1/08-review/site-review.json",
      kind: "assignment",
      items: assignments,
      spec_path:
        "seo/satellite-network/net-1/site-1/08-review/capture/manifest.json",
    },
  ]);
});

// satellite-review-pinned-modules (criterion 3): the subroutine enumerates no
// module ids — every proposal is directed at the item's handed pinned_modules
// list. The union is built from the frozen renderer tables themselves, so a
// new renderer release can never make the doc silently legal again.
test("rendered-satellite-review.md enumerates no module ids and directs proposals at pinned_modules", () => {
  const skillDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "dev-render-satellite");
  const doc = readFileSync(
    join(skillDir, "..", "test-audit-design-impeccable", "subroutines", "phases", "rendered-satellite-review.md"),
    "utf8",
  );
  // Pooled bundles carry modules.json; 1.12.0's package bundle does not and
  // carries no module table to enumerate.
  const allIds = new Set(
    readdirSync(join(skillDir, "renderers"))
      .filter((version) => existsSync(join(skillDir, "renderers", version, "modules.json")))
      .flatMap((version) => Object.values(loadVariantModuleTable(version)).flat()),
  );
  for (const id of allIds) {
    expect(new RegExp(`\\b${id}\\b`).test(doc), `doc must not enumerate module id ${id}`).toBe(false);
  }
  expect(doc).toContain("pinned_modules");
});

// ---------------------------------------------------------------------------
// network-variety-review: the finding schema the unit instructions and verify
// share (criterion 2) and the pair-to-request/blocked mapping (criterion 3).
// ---------------------------------------------------------------------------

const VARIETY_REASONS = {
  composition: "identical section stack",
  type: "same type pairing",
  colour: "same palette",
  imagery: "same hero photo treatment",
};

const VARIETY_FINDINGS = {
  _schema_version: "1.0.0",
  review_session_id: "rendered-review-r1-b1/homepage-variety",
  sites: ["site-1", "site-2"],
  capture_manifest_hashes: {
    "site-1": "a".repeat(64),
    "site-2": "b".repeat(64),
  },
  pairs: [
    { sites: ["site-1", "site-2"], same_design: true, reasons: VARIETY_REASONS },
  ],
};

const varietyRecords = async () =>
  await import("../../_shared/libraries/satellite-review-records");
const varietyVerify = async () =>
  await import("../scripts/verify-rendered-review");

test("parseVarietyFindings returns the parsed findings for a valid value", async () => {
  const { parseVarietyFindings } = await varietyRecords();
  expect(parseVarietyFindings(VARIETY_FINDINGS)).toEqual(VARIETY_FINDINGS);
});

test.each(["composition", "type", "colour", "imagery"])(
  "parseVarietyFindings rejects a pair missing the %s reason",
  async (aspect) => {
    const { parseVarietyFindings } = await varietyRecords();
    const reasons: Record<string, string> = { ...VARIETY_REASONS };
    delete reasons[aspect];
    const broken = {
      ...VARIETY_FINDINGS,
      pairs: [{ ...VARIETY_FINDINGS.pairs[0], reasons }],
    };
    expect(() => parseVarietyFindings(broken)).toThrow();
  },
);

test.each([
  ["a non-sha256 capture hash", { ...VARIETY_FINDINGS, capture_manifest_hashes: { "site-1": "x", "site-2": "b".repeat(64) } }],
  ["a non-pair sites entry", { ...VARIETY_FINDINGS, pairs: [{ ...VARIETY_FINDINGS.pairs[0], sites: ["site-1"] }] }],
  ["a capture hash for an unlisted site", { ...VARIETY_FINDINGS, capture_manifest_hashes: { ...VARIETY_FINDINGS.capture_manifest_hashes, "site-3": "c".repeat(64) } }],
])("parseVarietyFindings rejects %s", async (_name, broken) => {
  const { parseVarietyFindings } = await varietyRecords();
  expect(() => parseVarietyFindings(broken)).toThrow();
});

test("writeVarietyFindings writes schema-valid JSON a fresh parse accepts", async () => {
  const { parseVarietyFindings, writeVarietyFindings } = await varietyRecords();
  const root = mkdtempSync(join(tmpdir(), "variety-write-"));
  try {
    await writeVarietyFindings(root, VARIETY_FINDINGS as never);
    const written = JSON.parse(
      readFileSync(join(root, "08-review", "variety-findings.json"), "utf8"),
    );
    expect(parseVarietyFindings(written)).toEqual(VARIETY_FINDINGS);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("mergeVarietyFindings picks the first site still holding an allowance", async () => {
  const { mergeVarietyFindings } = await varietyVerify();
  const out = mergeVarietyFindings(
    VARIETY_FINDINGS as never,
    new Map([
      ["site-1", { repairs_used: 1, revision: 2 }],
      ["site-2", { repairs_used: 0, revision: 1 }],
    ]),
  );
  expect(out.blocked).toEqual([]);
  expect(out.requests.get("site-2")?.reasons.length).toBe(4);
  expect(out.requests.has("site-1")).toBe(false);
});

test("mergeVarietyFindings treats an undesigned site as holding its allowance", async () => {
  const { mergeVarietyFindings } = await varietyVerify();
  const out = mergeVarietyFindings(
    {
      ...VARIETY_FINDINGS,
      sites: ["site-1", "site-9"],
      pairs: [{ sites: ["site-1", "site-9"], same_design: true, reasons: VARIETY_REASONS }],
    } as never,
    new Map([["site-1", { repairs_used: 1, revision: 2 }]]),
  );
  expect(out.requests.has("site-9")).toBe(true);
  expect(out.blocked).toEqual([]);
});

test("mergeVarietyFindings merges two pairs' reasons onto one request", async () => {
  const { mergeVarietyFindings } = await varietyVerify();
  const findings = {
    ...VARIETY_FINDINGS,
    sites: ["site-1", "site-2", "site-3"],
    pairs: [
      { sites: ["site-1", "site-2"], same_design: true, reasons: VARIETY_REASONS },
      { sites: ["site-1", "site-3"], same_design: true, reasons: { ...VARIETY_REASONS, composition: "mirrored columns" } },
      { sites: ["site-2", "site-3"], same_design: false, reasons: VARIETY_REASONS },
    ],
  };
  const out = mergeVarietyFindings(
    findings as never,
    new Map([
      ["site-1", { repairs_used: 0, revision: 1 }],
      ["site-2", { repairs_used: 0, revision: 1 }],
      ["site-3", { repairs_used: 0, revision: 1 }],
    ]),
  );
  const request = out.requests.get("site-1");
  expect(request?.reasons.length).toBe(8);
  expect(request?.pairs).toEqual([
    ["site-1", "site-2"],
    ["site-1", "site-3"],
  ]);
  expect(out.requests.size).toBe(1);
});

test("mergeVarietyFindings blocks both sites of a pair with no allowance", async () => {
  const { mergeVarietyFindings } = await varietyVerify();
  const out = mergeVarietyFindings(
    VARIETY_FINDINGS as never,
    new Map([
      ["site-1", { repairs_used: 1, revision: 2 }],
      ["site-2", { repairs_used: 1, revision: 3 }],
    ]),
  );
  expect(out.requests.size).toBe(0);
  expect(out.blocked.map((row) => row.site)).toEqual(["site-1", "site-2"]);
  expect(out.blocked.map((row) => row.revision)).toEqual([2, 3]);
  expect(out.blocked.every((row) => row.reasons.length === 4)).toBe(true);
});

test("mergeVarietyFindings emits nothing for an all-distinct findings", async () => {
  const { mergeVarietyFindings } = await varietyVerify();
  const out = mergeVarietyFindings(
    {
      ...VARIETY_FINDINGS,
      pairs: [{ sites: ["site-1", "site-2"], same_design: false, reasons: VARIETY_REASONS }],
    } as never,
    new Map([["site-1", { repairs_used: 0, revision: 1 }]]),
  );
  expect(out.requests.size).toBe(0);
  expect(out.blocked).toEqual([]);
});

// Criterion 2's other half: the unit's instructions carry the same schema.
test("the rendered-satellite-variety subroutine names the finding schema keys and artifacts", () => {
  const doc = readFileSync(
    join(
      dirname(fileURLToPath(import.meta.url)),
      "..",
      "..",
      "test-audit-design-impeccable",
      "subroutines",
      "phases",
      "rendered-satellite-variety.md",
    ),
    "utf8",
  );
  for (const token of [
    "composition",
    "type",
    "colour",
    "imagery",
    "same_design",
    "capture_manifest_hashes",
    "variety-findings.json",
    "variety-spec.json",
    "home-1440.png",
    "home-360.png",
  ]) {
    expect(doc, "subroutine must name " + token).toContain(token);
  }
});

// site-design-producer (criterion 4): one automatic repair per design cycle —
// DESIGN_REPAIR_ALLOWANCE is 1, so repairs_used 0 still holds it and
// repairs_used 1 is spent; a site absent from the map holds it too.
test("the repair allowance is one per design cycle", async () => {
  const { DESIGN_REPAIR_ALLOWANCE } = await import("../../_shared/libraries/homepage-design");
  expect(DESIGN_REPAIR_ALLOWANCE).toBe(1);
});

test("mergeVarietyFindings holds the allowance only below repairs_used 1", async () => {
  const { mergeVarietyFindings } = await varietyVerify();
  const holds = mergeVarietyFindings(
    VARIETY_FINDINGS as never,
    new Map([
      ["site-1", { repairs_used: 0, revision: 1 }],
      ["site-2", { repairs_used: 0, revision: 1 }],
    ]),
  );
  expect(holds.blocked).toEqual([]);
  expect(holds.requests.size).toBe(1);
  const spent = mergeVarietyFindings(
    VARIETY_FINDINGS as never,
    new Map([
      ["site-1", { repairs_used: 1, revision: 2 }],
      ["site-2", { repairs_used: 1, revision: 2 }],
    ]),
  );
  expect(spent.requests.size).toBe(0);
  expect(spent.blocked.length).toBe(2);
});
