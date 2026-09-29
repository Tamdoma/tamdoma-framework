import { expect, test } from "bun:test";
import type {
  P1Result,
  ReviewFinding,
  SiteReview,
} from "../../_shared/libraries/satellite-review-records";
import {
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
