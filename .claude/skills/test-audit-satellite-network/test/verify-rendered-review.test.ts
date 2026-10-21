import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type {
  P1Result,
  ReviewFinding,
  SiteReview,
} from "../../_shared/libraries/satellite-review-records";
import {
  measuredStateFailures,
  mergeReviewFindings,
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
    mergeReviewFindings("net-1", ["site-1"], reviews);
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
  expect(mergeReviewFindings("net-1", ["site-1"], reviews)).toEqual([]);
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
  ]) {
    expect(rubric, "rubric must name " + token).toContain(token);
  }
});

test("mergeReviewFindings still merges assignment findings into one repair entry", () => {
  const assignments: Extract<ReviewFinding, { kind: "assignment" }>[] = [
    {
      kind: "assignment",
      slots: { hero: "mod-a" },
      failure: "chrome identical to site-2",
    },
    {
      kind: "assignment",
      slots: { footer: "mod-b" },
      failure: "footer identical to site-3",
    },
  ];
  const repairs = mergeReviewFindings(
    "net-1",
    ["site-1"],
    reviewsWith(assignments),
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
