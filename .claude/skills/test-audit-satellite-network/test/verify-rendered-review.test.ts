import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type {
  P1Result,
  ReviewFinding,
  SiteReview,
  VarietyCarry,
} from "../../_shared/libraries/satellite-review-records";
import { measuredStateFailures } from "../../_shared/libraries/measured-state-failures";
import {
  mergeReviewFindings,
  mergeVarietyFindings,
  requireMenuOpenEvidence,
} from "../scripts/verify-rendered-review";

const review = (result: "pass" | "fail", findings: ReviewFinding[]): SiteReview => ({
  _schema_version: "1.0.0",
  site_id: "site-1",
  build_record_hash: "a".repeat(64),
  dist_tree_hash: "b".repeat(64),
  capture_manifest_hash: "c".repeat(64),
  review_session_id: "session-1",
  p1: [],
  result,
  findings,
});

const reviewsWith = (findings: ReviewFinding[], result: "pass" | "fail" = "fail") =>
  new Map<string, { review: SiteReview }>([
    ["site-1", { review: review(result, findings) }],
  ]);

// halt-record: mergeReviewFindings collects each repair class into a
// `halts` entry (code + route detail); the caller throws one halt after the
// design merge. The detail strings equal the old thrown messages without
// the 'HALT: <CODE>: ' wrapper.
test("mergeReviewFindings collects PAGE_CONTENT_REPAIR_REQUIRED naming site and page", () => {
  const reviews = reviewsWith([
    { kind: "page_content", url_path: "/pricing", failure: "thin pricing copy" },
  ]);
  const out = mergeReviewFindings("net-1", ["site-1"], reviews);
  expect(out.repairs).toEqual([]);
  expect(out.halts).toEqual([
    {
      code: "PAGE_CONTENT_REPAIR_REQUIRED",
      detail: "site=site-1 url_path=/pricing: thin pricing copy",
    },
  ]);
});

test("mergeReviewFindings collects PHOTO_REPAIR_REQUIRED naming site, photos path and entry on a photo finding", () => {
  const reviews = reviewsWith([
    {
      kind: "photo",
      photos_path: "site-1/06-images/photos.json",
      entry_index: 2,
      failure: "placement mix repeated on site-2",
    },
  ]);
  const out = mergeReviewFindings("net-1", ["site-1"], reviews);
  expect(out.repairs).toEqual([]);
  // photo-verdict-carry criterion 6: one line per failing photo (a broken
  // photo with no verdict names asset_href=none), then the re-place route.
  expect(out.halts).toEqual([
    {
      code: "PHOTO_REPAIR_REQUIRED",
      detail:
        "site=site-1 photos=site-1/06-images/photos.json entry=2 asset_href=none broken: placement mix repeated on site-2\nre-place through the photo-gate --reply done --placements, then rebuild and rendered review",
    },
  ]);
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
  const out = mergeReviewFindings("net-1", ["site-1"], reviews);
  expect(out.repairs).toEqual([]);
  expect(out.halts).toEqual([]);
});

test("mergeReviewFindings merges chrome findings into one undispatched repair entry per site", () => {
  const chrome: Extract<ReviewFinding, { kind: "chrome" }>[] = [
    { kind: "chrome", field: "nav.font_family", failure: "nav font identical to site-2" },
    { kind: "chrome", field: "footer.alignment", failure: "footer identical to site-3" },
  ];
  const out = mergeReviewFindings(
    "net-1",
    ["site-1"],
    reviewsWith(chrome),
  );
  expect(out.halts).toEqual([]);
  // check.review A-F2: the chrome entry is an undispatched operator
  // disposition — the review batch repairs only entries whose units it may
  // edit, and 04-content/chrome.json belongs to the design lane.
  expect(out.repairs).toEqual([
    {
      unit_id: "site-1/chrome",
      path: "site-1/04-content/chrome.json",
      kind: "chrome",
      items: chrome,
      producer: "operator",
      judgment: "chrome-repair",
      spec_path:
        "seo/satellite-network/net-1/site-1/08-review/site-review.json",
    },
  ]);
});

// all-kind-design-review (plan D5): design findings never produce a dispatch
// entry — they feed mergeVarietyFindings' design-request merge, so a failed
// review carrying only design findings passes the merge empty.
test("mergeReviewFindings returns no dispatch entry for design-only findings", () => {
  const reviews = reviewsWith([
    {
      kind: "design",
      url_path: "/pricing",
      failure: "site.css hides the pricing h1",
    },
  ]);
  const out = mergeReviewFindings("net-1", ["site-1"], reviews);
  expect(out.repairs).toEqual([]);
  expect(out.halts).toEqual([]);
});

test("mergeReviewFindings halts REVIEW_FINDINGS_MISSING on a bare failed review", () => {
  let thrown: unknown;
  try {
    mergeReviewFindings("net-1", ["site-1"], reviewsWith([]));
  } catch (error) {
    thrown = error;
  }
  expect((thrown as { code?: string })?.code).toBe("REVIEW_FINDINGS_MISSING");
  expect((thrown as Error).message).toBe(
    "HALT: REVIEW_FINDINGS_MISSING: site=site-1: failed review carries no findings",
  );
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
  broken_labels: 0,
  clip_ancestors: [],
  overflow_x_px: 0,
  toggle_visible: true,
};
// package-desktop-nav: the desktop shape is the emitted nav form plus the
// inline-only judged fields; rows and links ride along as diagnostics.
const PASSING_DESKTOP_HEADER = {
  form: "inline",
  wrapped: false,
  broken_labels: 0,
  overflow_px: 0,
  links: 3,
  rows: 1,
};

// grouped-site-nav criterion 7: the open-panel capture passes a fitting
// panel and fails overflow past the viewport or a hidden panel link.
const PASSING_NAV_GROUPS = { groups: 2, overflow_px: 0, hidden_links: 0 };

const MEASURED_CASES: Array<{
  name: string;
  state: "menu-open" | "header" | "nav-groups";
  width: number;
  measured: Record<string, unknown>;
  failures: string[];
}> = [
  { name: "menu-open passes", state: "menu-open", width: 390, measured: PASSING_MENU_OPEN, failures: [] },
  { name: "menu-open still open", state: "menu-open", width: 390, measured: { ...PASSING_MENU_OPEN, open: false }, failures: ["open"] },
  { name: "menu-open no controls", state: "menu-open", width: 390, measured: { ...PASSING_MENU_OPEN, controls: 0 }, failures: ["controls"] },
  { name: "menu-open last link hidden", state: "menu-open", width: 390, measured: { ...PASSING_MENU_OPEN, last_link_visible: false }, failures: ["last_link_visible"] },
  { name: "menu-open tap did not close", state: "menu-open", width: 390, measured: { ...PASSING_MENU_OPEN, closes: { tap: { closed: false, focus_on_toggle: true } } }, failures: ["closes.tap.closed"] },
  { name: "menu-open close dropped focus", state: "menu-open", width: 390, measured: { ...PASSING_MENU_OPEN, closes: { tap: { closed: true, focus_on_toggle: false } } }, failures: ["closes.tap.focus_on_toggle"] },
  { name: "menu-open JS-off open failed", state: "menu-open", width: 390, measured: { ...PASSING_MENU_OPEN, js_off: { opens: false, closes: true } }, failures: ["js_off.opens"] },
  { name: "menu-open JS-off close failed", state: "menu-open", width: 390, measured: { ...PASSING_MENU_OPEN, js_off: { opens: true, closes: false } }, failures: ["js_off.closes"] },
  { name: "phone header passes", state: "header", width: 360, measured: PASSING_PHONE_HEADER, failures: [] },
  { name: "phone header clips the brand", state: "header", width: 360, measured: { ...PASSING_PHONE_HEADER, brand_clipped: true }, failures: ["brand_clipped"] },
  { name: "phone header overflows the page", state: "header", width: 360, measured: { ...PASSING_PHONE_HEADER, overflow_x_px: 4 }, failures: ["overflow_x_px"] },
  { name: "phone header hides the toggle", state: "header", width: 360, measured: { ...PASSING_PHONE_HEADER, toggle_visible: false }, failures: ["toggle_visible"] },
  { name: "phone header broken label at 360", state: "header", width: 360, measured: { ...PASSING_PHONE_HEADER, broken_labels: 1 }, failures: ["broken_labels"] },
  { name: "phone header broken label at 390", state: "header", width: 390, measured: { ...PASSING_PHONE_HEADER, broken_labels: 1 }, failures: ["broken_labels"] },
  { name: "phone header missing broken_labels needs recapture", state: "header", width: 360, measured: { ...PASSING_PHONE_HEADER, broken_labels: undefined }, failures: ["missing field: broken_labels"] },
  { name: "desktop header passes a one-row bar", state: "header", width: 1440, measured: PASSING_DESKTOP_HEADER, failures: [] },
  { name: "desktop header passes a rail", state: "header", width: 1440, measured: { ...PASSING_DESKTOP_HEADER, rows: 4 }, failures: [] },
  { name: "desktop header passes a collapsed toggle", state: "header", width: 1024, measured: { form: "collapsed", wrapped: false, broken_labels: 0, overflow_px: 0, links: 0, rows: 0 }, failures: [] },
  { name: "desktop header wrapped", state: "header", width: 1440, measured: { ...PASSING_DESKTOP_HEADER, wrapped: true, rows: 2 }, failures: ["wrapped"] },
  { name: "desktop header broken label", state: "header", width: 1440, measured: { ...PASSING_DESKTOP_HEADER, broken_labels: 1 }, failures: ["broken_labels"] },
  { name: "desktop header missing broken_labels needs recapture", state: "header", width: 1440, measured: { ...PASSING_DESKTOP_HEADER, broken_labels: undefined }, failures: ["missing field: broken_labels"] },
  { name: "desktop header overflow", state: "header", width: 1440, measured: { ...PASSING_DESKTOP_HEADER, overflow_px: 9 }, failures: ["overflow_px"] },
  { name: "desktop header no nav", state: "header", width: 1440, measured: { form: "none", wrapped: false, broken_labels: 0, overflow_px: 0, links: 0, rows: 0 }, failures: ["form"] },
  { name: "desktop header bar plus toggle", state: "header", width: 1440, measured: { ...PASSING_DESKTOP_HEADER, form: "both" }, failures: ["form"] },
  { name: "desktop header old shape needs recapture", state: "header", width: 1440, measured: { rows: 1, overflow_px: 0 }, failures: ["missing field: form"] },
  { name: "desktop header missing links needs recapture", state: "header", width: 1440, measured: { form: "inline", wrapped: false, broken_labels: 0, overflow_px: 0, rows: 1 }, failures: ["missing field: links"] },
  { name: "menu-open missing closes field", state: "menu-open", width: 390, measured: { open: true, controls: 1, last_link_visible: true }, failures: ["closes"] },
  { name: "menu-open missing js_off field", state: "menu-open", width: 390, measured: { ...PASSING_MENU_OPEN, js_off: undefined }, failures: ["js_off"] },
  { name: "phone header missing brand fields", state: "header", width: 360, measured: { overflow_x_px: 0 }, failures: ["brand_clipped"] },
  { name: "nav-groups passes a fitting panel", state: "nav-groups", width: 1024, measured: PASSING_NAV_GROUPS, failures: [] },
  { name: "nav-groups passes at 1440", state: "nav-groups", width: 1440, measured: PASSING_NAV_GROUPS, failures: [] },
  { name: "nav-groups panel overflows the viewport", state: "nav-groups", width: 1024, measured: { ...PASSING_NAV_GROUPS, overflow_px: 340 }, failures: ["overflow_px"] },
  { name: "nav-groups hides a panel link", state: "nav-groups", width: 1440, measured: { ...PASSING_NAV_GROUPS, hidden_links: 1 }, failures: ["hidden_links"] },
  { name: "nav-groups missing groups needs recapture", state: "nav-groups", width: 1024, measured: { overflow_px: 0, hidden_links: 0 }, failures: ["missing field: groups"] },
];

test("measuredStateFailures returns the rubric's failure per shared case", () => {
  for (const c of MEASURED_CASES) {
    const failures = measuredStateFailures(c.state, c.measured, c.width);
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

// package-layout-repair: the design-request merge runs with no judged
// pairs at one-site count (D4) and names the site review as spec on
// finding-driven rows (D5).
test("mergeVarietyFindings routes design findings with no judged pairs", () => {
  const out = mergeVarietyFindings(
    null,
    new Map([["site-1", { repairs_used: 0, revision: 1 }]]),
    new Map([["site-1", ["/: site.css hides the h1 under .nav-menu"]]]),
  );
  const request = out.get("site-1");
  expect(request?.reasons).toEqual(["/: site.css hides the h1 under .nav-menu"]);
  expect(request?.pairs).toEqual([]);
  expect(request?.spec_path).toBe("site-1/08-review/site-review.json");
});

// leftover-pairs-reach-gate criterion 4 (replacing the pre-leaf blocked-row
// expectation): a spent finding-driven site writes no request and collects
// DESIGN_REPAIR_REQUIRED naming the site, the finding and the
// operator_named_sites route.
test("mergeVarietyFindings halts DESIGN_REPAIR_REQUIRED for a finding-driven site whose allowance is spent", () => {
  const halts: Array<{ code: string; detail: string }> = [];
  const out = mergeVarietyFindings(
    null,
    new Map([["site-1", { repairs_used: 1, revision: 2 }]]),
    new Map([["site-1", ["/: site.css wraps the Menu label"]]]),
    undefined,
    undefined,
    halts,
  );
  expect(out.size).toBe(0);
  expect(halts).toEqual([
    {
      code: "DESIGN_REPAIR_REQUIRED",
      detail: "site=site-1 /: site.css wraps the Menu label; write 00-network/homepage-design-request.json with operator_named_sites",
    },
  ]);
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
    "form",
    "wrapped",
    "broken_labels",
    "links",
    "nav-groups",
    "hidden_links",
    "groups",
  ]) {
    expect(rubric, "rubric must name " + token).toContain(token);
  }
});

// package-layout-repair (criterion 5): the reviewer instructions state the
// ownership rule verify routes on — design files a package file or selector,
// every other defect keeps its lane, an unidentified owner stays
// page_content — and the design finding fields are url_path + failure.
test("the rubric states the design ownership rule and design finding fields", () => {
  const rubric = readFileSync(
    join(__dirname, "..", "..", "test-audit-design-impeccable", "subroutines", "phases", "rendered-satellite-review.md"),
    "utf8",
  );
  for (const token of [
    "package file or selector",
    "site.css",
    "chrome.html",
    "no identified owner",
    "page_content",
    "photo",
    "chrome",
  ]) {
    expect(rubric, "rubric must name " + token).toContain(token);
  }
  expect(rubric, "rubric must name the design finding's url_path and failure fields").toMatch(
    /`design`[^\n]*`url_path`[^\n]*`failure`/,
  );
});

// ---------------------------------------------------------------------------
// network-variety-review (plan D2): the kind/state finding schema the unit
// instructions and verify share. Pair-to-request routing coverage lives in
// all-kind-review.test.ts; only the parser and writer surfaces stay here.
// ---------------------------------------------------------------------------

const VARIETY_REASONS = {
  composition: "identical section stack",
  type: "same type pairing",
  colour: "same palette",
  imagery: "same hero photo treatment",
};

const VARIETY_FINDINGS = {
  _schema_version: "1.2.0",
  homepage_photos: {
    sites: [{ site: "site-1", photos: [] }, { site: "site-2", photos: [] }],
    call: "not_converged",
    reason: "fixture: no two home pages show the same photo subject",
    groups: [],
  },
  review_session_id: "rendered-review-r1-b1/network-variety",
  sites: ["site-1", "site-2"],
  capture_manifest_hashes: {
    "site-1": "a".repeat(64),
    "site-2": "b".repeat(64),
  },
  pairs: [
    { sites: ["site-1", "site-2"], page_kind: "home", state: "default", same_design: true, reasons: VARIETY_REASONS },
    { sites: ["site-1", "site-2"], state: "desktop-chrome", same_design: false, reasons: VARIETY_REASONS },
    { sites: ["site-1", "site-2"], state: "phone-menu-open", same_design: false, reasons: VARIETY_REASONS },
  ],
};

const varietyRecords = async () =>
  await import("../../_shared/libraries/satellite-review-records");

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
  ["a chrome-state pair carrying page_kind", { ...VARIETY_FINDINGS, pairs: [{ sites: ["site-1", "site-2"], state: "desktop-chrome", page_kind: "home", same_design: false, reasons: VARIETY_REASONS }] }],
  ["a default-state pair missing page_kind", { ...VARIETY_FINDINGS, pairs: [{ sites: ["site-1", "site-2"], state: "default", same_design: false, reasons: VARIETY_REASONS }] }],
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
    // variety-pair-carry: the writer stamps capture_manifest_hashes from the
    // current manifests — absent in this bare root, so sha256 of empty — and
    // records design_keys. Everything else round-trips verbatim.
    const emptyHash = createHash("sha256").update("").digest("hex");
    const expected = {
      ...VARIETY_FINDINGS,
      capture_manifest_hashes: { "site-1": emptyHash, "site-2": emptyHash },
      design_keys: {},
    };
    expect(parseVarietyFindings(written)).toEqual(expected);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// variety-pair-carry F1: the worker hashes the capture manifests before
// judging and sends those hashes with its findings. A peer recaptured since
// means the payload certifies evidence that no longer exists; the writer
// must refuse rather than stamp the new capture's hashes over the stale
// judgment.
test("writeVarietyFindings refuses a worker payload judged on a capture that moved since", async () => {
  const { writeVarietyFindings } = await varietyRecords();
  const root = mkdtempSync(join(tmpdir(), "variety-stale-write-"));
  try {
    const capture = (siteId: string, bytes: string): void => {
      const dir = join(root, siteId, "08-review", "capture");
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "manifest.json"), bytes);
    };
    capture("site-1", "site-1 capture v1");
    capture("site-2", "site-2 capture v1");
    const hashOf = (bytes: string): string => createHash("sha256").update(bytes).digest("hex");
    const workerInput = {
      ...VARIETY_FINDINGS,
      capture_manifest_hashes: {
        "site-1": hashOf("site-1 capture v1"),
        "site-2": hashOf("site-2 capture v1"),
      },
    };
    // A peer recaptured since the worker read: the capture the site-2
    // verdicts were judged on no longer exists.
    capture("site-2", "site-2 capture v2");
    await expect(writeVarietyFindings(root, workerInput as never)).rejects.toThrow(/site-2/);
    // The canonical file is untouched by the refused write.
    expect(existsSync(join(root, "08-review", "variety-findings.json"))).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// variety-pair-carry F5: the worker writes scratch JSON whose
// capture_manifest_hashes may omit a site; the writer must refuse naming
// the field and site, not crash formatting an undefined hash.
test("writeVarietyFindings refuses an omitted site binding naming the field and site", async () => {
  const { writeVarietyFindings } = await varietyRecords();
  const root = mkdtempSync(join(tmpdir(), "variety-missing-hash-"));
  try {
    const dir = join(root, "site-1", "08-review", "capture");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "manifest.json"), "site-1 capture");
    const dirTwo = join(root, "site-2", "08-review", "capture");
    mkdirSync(dirTwo, { recursive: true });
    writeFileSync(join(dirTwo, "manifest.json"), "site-2 capture");
    const workerInput = {
      ...VARIETY_FINDINGS,
      capture_manifest_hashes: {
        "site-1": createHash("sha256").update("site-1 capture").digest("hex"),
      },
    };
    await expect(writeVarietyFindings(root, workerInput as never)).rejects.toThrow(/capture_manifest_hashes\.site-2/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// variety-pair-carry F2: two verdicts for one judged position — including
// the pair listed in reverse order — must refuse the write, not collapse to
// the last one. Duplicates at a carried position stay harmless: the merge
// replaces them with the carried verdict.
test("writeVarietyFindings refuses duplicate verdicts at a judged position but replaces them at a carried one", async () => {
  const { parseVarietyFindings, writeVarietyCarry, writeVarietyFindings } = await varietyRecords();
  const root = mkdtempSync(join(tmpdir(), "variety-duplicate-write-"));
  try {
    const judged = VARIETY_FINDINGS.pairs[0];
    const reversedDuplicate = {
      ...judged,
      sites: ["site-2", "site-1"],
      same_design: false,
      reasons: { composition: "contradiction", type: "contradiction", colour: "contradiction", imagery: "contradiction" },
    };
    const workerInput = parseVarietyFindings({
      ...VARIETY_FINDINGS,
      pairs: [...VARIETY_FINDINGS.pairs, reversedDuplicate],
    });
    await expect(writeVarietyFindings(root, workerInput)).rejects.toThrow(/duplicate/i);

    const chromePositions: VarietyCarry["judge"] = [
      { sites: ["site-1", "site-2"], state: "desktop-chrome" },
      { sites: ["site-1", "site-2"], state: "phone-menu-open" },
    ];
    await writeVarietyCarry(root, {
      _schema_version: "1.0.0",
      carried: [workerInput.pairs[1]],
      judge: [
        { sites: ["site-1", "site-2"], state: "default", page_kind: "home" },
        chromePositions[1],
      ],
      design_keys: {},
    });
    await expect(writeVarietyFindings(root, workerInput)).rejects.toMatchObject({ code: "VARIETY_WRITE_DUPLICATE" });

    // With the position carried, the same duplicate input writes: the
    // carried verdict replaces every worker entry at its position.
    await writeVarietyCarry(root, {
      _schema_version: "1.0.0",
      carried: [workerInput.pairs[0]],
      judge: chromePositions,
      design_keys: {},
    });
    await writeVarietyFindings(root, workerInput);
    const written = JSON.parse(readFileSync(join(root, "08-review", "variety-findings.json"), "utf8"));
    const positions = written.pairs.filter(
      (pair: { state: string }) => pair.state === "default",
    );
    expect(positions).toHaveLength(1);
    expect(positions[0].same_design).toBe(true);
    expect(positions[0].reasons.composition).not.toBe("contradiction");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// Criterion 2's other half: the unit's instructions carry the same schema.
test("the rendered-satellite-variety subroutine names the finding schema keys and artifacts", () => {
  const doc = readFileSync(
    join(
      __dirname,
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
    "desktop-chrome",
    "phone-menu-open",
    "page_kind",
  ]) {
    expect(doc, "subroutine must name " + token).toContain(token);
  }
});

// envelope-one-path criterion 5: the gate reads the network id only from
// inputs.network_id; a handoff without a non-empty string there is refused
// INVALID_GATE_HANDOFF with no CLI fallback.
test("verifyRenderedReview refuses a gate handoff without inputs.network_id", async () => {
  const { verifyRenderedReview } = await import("../scripts/verify-rendered-review");
  const root = mkdtempSync(join(tmpdir(), "verify-nid-"));
  try {
    const gatePath = join(root, "gate.json");
    writeFileSync(
      gatePath,
      JSON.stringify({
        $schema: "handoff-v1",
        id: "gate-no-nid",
        phase: "network-review-verify",
        inputs: {},
        outputs: { log_path: join(root, "gate.log.json") },
      }),
    );
    await expect(verifyRenderedReview(gatePath)).rejects.toThrow(
      "INVALID_GATE_HANDOFF",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("verifyRenderedReview refuses a non-string inputs.network_id", async () => {
  const { verifyRenderedReview } = await import("../scripts/verify-rendered-review");
  const root = mkdtempSync(join(tmpdir(), "verify-nid-"));
  try {
    const gatePath = join(root, "gate.json");
    writeFileSync(
      gatePath,
      JSON.stringify({
        $schema: "handoff-v1",
        id: "gate-bad-nid",
        phase: "network-review-verify",
        inputs: { network_id: 7 },
        outputs: { log_path: join(root, "gate.log.json") },
      }),
    );
    await expect(verifyRenderedReview(gatePath)).rejects.toThrow(
      "INVALID_GATE_HANDOFF",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
