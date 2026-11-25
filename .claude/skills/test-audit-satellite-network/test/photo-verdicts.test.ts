import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  mergeReviewFindings,
  requirePhotoVerdicts,
} from "../scripts/verify-rendered-review";
import {
  PHOTO_RELEVANCE_RULE_VERSION,
  photoInputKey,
  type PhotoVerdict,
  type ReviewFinding,
  type SiteReview,
} from "../../_shared/libraries/satellite-review-records";

// photo-relevance-review (brief criteria 1-2): the verdict mechanics are
// proven at the verifier's own boundary — the site fixture feeds
// requirePhotoVerdicts the real photos.json, sitemap and dist tree it reads.
// Red at planning: PHOTO_VERDICTS_INVALID, the verdict field and the rule
// constants do not exist yet.

const sha256Hex = (text: string): string =>
  createHash("sha256").update(text).digest("hex");

const assetHref = (page: string, bytes: string, ext: string): string =>
  "/assets/" + page + "." + sha256Hex(bytes).slice(0, 16) + "." + ext;

interface PhotoFixture {
  file: string;
  page: string;
  urlPath: string;
  bytes: string;
}

interface StagedSite {
  root: string;
  photosJson: { entries: Array<{ file: string; page: string; placement: string; target: string; decorative: boolean; alt?: string }>; _schema_version: string; _content_hashes: Record<string, string> };
}

const writeFile = (file: string, content: string): void => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
};

// Stage the verifier's real inputs: 06-images/photos.json plus the source
// bytes under 06-images/pages/<slug>/, the sitemap's slug -> url_path rows
// and the built dist page + hashed asset each entry resolves to.
const stagePhotoSite = (id: string, photos: PhotoFixture[]): { site: StagedSite; cleanup: () => void } => {
  const root = mkdtempSync(join(tmpdir(), "photo-verdicts-" + id + "-"));
  const pages: Array<{ url_path: string; page_kind: string; slug: string }> = [];
  const seen = new Map<string, string>();
  for (const photo of photos) {
    if (!seen.has(photo.page)) {
      pages.push({ url_path: photo.urlPath, page_kind: "article", slug: photo.page });
      seen.set(photo.page, photo.urlPath);
    }
    writeFile(
      join(root, "06-images", "pages", photo.page, photo.file),
      photo.bytes,
    );
    const href = assetHref(photo.page, photo.bytes, photo.file.split(".").pop()!);
    const distPage = photo.urlPath === "/" ? "index.html" : photo.urlPath.slice(1) + "/index.html";
    const existing = join(root, "07-build", "dist", distPage);
    let html = "";
    try {
      html = readFileSync(existing, "utf8");
    } catch {
      html = "<html><body><p>page " + photo.urlPath + "</p></body></html>";
    }
    writeFile(existing, html.replace("</body>", '<img src="' + href + '" alt="photo"></body>'));
    writeFile(join(root, "07-build", "dist", href.slice(1)), photo.bytes);
    writeFile(join(root, "04-content", "pages", photo.page + ".md"), "---\nslug: " + photo.page + "\nurl_path: " + photo.urlPath + "\n---\n\nbody\n");
  }
  writeFile(
    join(root, "03-ia", "sitemap.json"),
    JSON.stringify({ site_id: "site-1", pages }),
  );
  const photosJson = {
    _schema_version: "1.0.0",
    entries: photos.map((photo) => ({
      file: photo.file,
      page: photo.page,
      placement: "inline",
      target: "0:after",
      decorative: true,
    })),
    _content_hashes: {},
  };
  writeFile(join(root, "06-images", "photos.json"), JSON.stringify(photosJson));
  // photo-verdict-carry: prep's carry file, judging every entry.
  writeFile(join(root, "08-review", "photo-carry.json"), JSON.stringify({
    _schema_version: "1.0.0", site_id: "site-1", carried: [], judge: photos.map((_photo, index) => index), no_carry_reason: "no prior review",
  }));
  return { site: { root, photosJson }, cleanup: () => rmSync(root, { recursive: true, force: true }) };
};

const verdictFor = (photos: PhotoFixture[], index: number, overrides: Partial<PhotoVerdict> = {}): PhotoVerdict => {
  const entry = photos[index];
  return {
    entry_index: index,
    url_path: entry.urlPath,
    asset_href: assetHref(entry.page, entry.bytes, entry.file.split(".").pop()!),
    rule_version: PHOTO_RELEVANCE_RULE_VERSION,
    result: "pass",
    shows: "the page's treatment room",
    ...overrides,
  };
};

const review = (result: "pass" | "fail", findings: ReviewFinding[], photos?: PhotoVerdict[]): SiteReview => ({
  _schema_version: "1.0.0",
  site_id: "site-1",
  build_record_hash: "a".repeat(64),
  dist_tree_hash: "b".repeat(64),
  capture_manifest_hash: "c".repeat(64),
  review_session_id: "session-1",
  p1: [],
  result,
  findings,
  photos,
});

const PHOTOS: PhotoFixture[] = [
  { file: "laser.webp", page: "laser", urlPath: "/laser", bytes: "laser-bytes" },
  { file: "filler.webp", page: "filler", urlPath: "/filler", bytes: "filler-bytes" },
];

describe("requirePhotoVerdicts", () => {
  const run = async (photos: PhotoFixture[], siteReview: SiteReview): Promise<{ code?: string; message?: string }> => {
    const { site, cleanup } = stagePhotoSite("t" + Math.random().toString(36).slice(2, 8), photos);
    try {
      // photo-verdict-carry: verdicts carry the staged inputs' key and a fail
      // verdict its failure, so each case reaches the binding check it names.
      const keyed = siteReview.photos?.map((verdict) => ({
        ...verdict,
        input_key: verdict.entry_index < photos.length ? photoInputKey(site.root, "site-1", verdict.entry_index) : "e".repeat(64),
        ...(verdict.result === "fail" ? { failure: "fixture failure" } : {}),
      }));
      await requirePhotoVerdicts(site.root, "site-1", { ...siteReview, ...(keyed === undefined ? {} : { photos: keyed }) });
      return {};
    } catch (error) {
      return { code: (error as { code?: string })?.code, message: (error as Error).message };
    } finally {
      cleanup();
    }
  };

  test("accepts a verdict set covering every entry", async () => {
    const outcome = await run(PHOTOS, review("pass", [], PHOTOS.map((_p, i) => verdictFor(PHOTOS, i))));
    expect(outcome.code).toBeUndefined();
  });

  test("refuses when a current entry has no verdict", async () => {
    const outcome = await run(PHOTOS, review("pass", [], [verdictFor(PHOTOS, 0)]));
    expect(outcome.code).toBe("PHOTO_VERDICTS_INVALID");
    expect(outcome.message).toContain("site-1");
    expect(outcome.message).toContain("entry=1");
  });

  test("refuses a verdict naming an entry that does not exist", async () => {
    const outcome = await run(PHOTOS, review("pass", [], [...PHOTOS.map((_p, i) => verdictFor(PHOTOS, i)), verdictFor(PHOTOS, 0, { entry_index: 5 })]));
    expect(outcome.code).toBe("PHOTO_VERDICTS_INVALID");
    expect(outcome.message).toContain("entry=5");
  });

  test("refuses a verdict whose url_path is not the entry's built page", async () => {
    const outcome = await run(PHOTOS, review("pass", [], [
      verdictFor(PHOTOS, 0, { url_path: "/filler" }),
      verdictFor(PHOTOS, 1),
    ]));
    expect(outcome.code).toBe("PHOTO_VERDICTS_INVALID");
    expect(outcome.message).toContain("entry=0");
  });

  test("refuses a verdict whose asset href the entry's built page does not reference", async () => {
    // A wrong-entry asset (the verdict names a real asset that ships on the
    // other page) must be caught by the page binding alone: the two sources
    // carry identical bytes so the byte check cannot rescue or mask it.
    const twin: PhotoFixture[] = [
      { ...PHOTOS[0], bytes: "same-bytes" },
      { ...PHOTOS[1], bytes: "same-bytes" },
    ];
    const wrongHref = assetHref("filler", "same-bytes", "webp");
    const outcome = await run(twin, review("pass", [], [
      verdictFor(twin, 0, { asset_href: wrongHref }),
      verdictFor(twin, 1),
    ]));
    expect(outcome.code).toBe("PHOTO_VERDICTS_INVALID");
    expect(outcome.message).toContain("entry=0");
    expect(outcome.message).toContain(wrongHref);
  });

  test("refuses a verdict whose asset bytes differ from the current source file", async () => {
    const swappedHref = assetHref("laser", "stale-bytes", "webp");
    const { site, cleanup } = stagePhotoSite("swap", PHOTOS);
    try {
      // The source was replaced after the build: the dist asset keeps the
      // old bytes while 06-images/pages/ holds the new file.
      writeFile(join(site.root, "07-build", "dist", swappedHref.slice(1)), "stale-bytes");
      const existing = join(site.root, "07-build", "dist", "laser", "index.html");
      writeFileSync(existing, readFileSync(existing, "utf8").replace("</body>", '<img src="' + swappedHref + '" alt="swapped"></body>'));
      const verdicts = [verdictFor(PHOTOS, 0, { asset_href: swappedHref }), verdictFor(PHOTOS, 1)];
      const siteReview = review("pass", [], verdicts);
      let outcome: { code?: string; message?: string } = {};
      try {
        await requirePhotoVerdicts(site.root, "site-1", siteReview);
      } catch (error) {
        outcome = { code: (error as { code?: string })?.code, message: (error as Error).message };
      }
      expect(outcome.code).toBe("PHOTO_VERDICTS_INVALID");
      expect(outcome.message).toContain("entry=0");
    } finally {
      cleanup();
    }
  });

  test("refuses a verdict carrying a different rule version", async () => {
    const outcome = await run(PHOTOS, review("pass", [], [
      verdictFor(PHOTOS, 0, { rule_version: "0.0.0" }),
      verdictFor(PHOTOS, 1),
    ]));
    expect(outcome.code).toBe("PHOTO_VERDICTS_INVALID");
    expect(outcome.message).toContain("entry=0");
    expect(outcome.message).toContain("0.0.0");
  });

  // photo-rule-judges-anatomy criterion 2: a verdict judged under the
  // previous rule version is refused once the rule moves to 1.1.0.
  test("refuses a verdict recorded under rule 1.0.0", async () => {
    const outcome = await run(PHOTOS, review("pass", [], [
      verdictFor(PHOTOS, 0, { rule_version: "1.0.0" }),
      verdictFor(PHOTOS, 1),
    ]));
    expect(outcome.code).toBe("PHOTO_VERDICTS_INVALID");
    expect(outcome.message).toContain("entry=0");
    expect(outcome.message).toContain("1.0.0");
  });

  test("a site with no photos.json entries needs no verdicts", async () => {
    const outcome = await run([], review("pass", []));
    expect(outcome.code).toBeUndefined();
    const empty = await run([], review("pass", [], []));
    expect(empty.code).toBeUndefined();
  });

  test("refuses verdicts when photos.json holds no entries", async () => {
    const outcome = await run([], review("pass", [], [verdictFor(PHOTOS, 0)]));
    expect(outcome.code).toBe("PHOTO_VERDICTS_INVALID");
  });

  test("refuses a fail verdict in a review whose result is pass", async () => {
    const outcome = await run(PHOTOS, review("pass", [], [
      verdictFor(PHOTOS, 0, { result: "fail" }),
      verdictFor(PHOTOS, 1),
    ]));
    expect(outcome.code).toBe("PHOTO_VERDICTS_INVALID");
    expect(outcome.message).toContain("entry=0");
  });

  test("accepts a fail verdict paired with a matching photo finding", async () => {
    const outcome = await run(PHOTOS, review("fail", [
      { kind: "photo", photos_path: "site-1/06-images/photos.json", entry_index: 0, failure: "off-topic laser" },
    ], [
      verdictFor(PHOTOS, 0, { result: "fail" }),
      verdictFor(PHOTOS, 1),
    ]));
    expect(outcome.code).toBeUndefined();
  });
});

// Criterion 2's message half: the fail-verdict halt carries the re-place
// route the operator must run — photo gate --reply done --placements, then
// rebuild and rendered review.
test("mergeReviewFindings names the re-place route in PHOTO_REPAIR_REQUIRED", () => {
  const reviews = new Map<string, { review: SiteReview }>([
    ["site-1", {
      review: review("fail", [
        { kind: "photo", photos_path: "site-1/06-images/photos.json", entry_index: 2, failure: "stock beach photo on a CO2 laser page" },
      ], [
        { entry_index: 0, url_path: "/laser", asset_href: "/assets/laser.a1b2c3d4e5f60718.webp", rule_version: PHOTO_RELEVANCE_RULE_VERSION, result: "pass", shows: "laser device" },
        { entry_index: 1, url_path: "/filler", asset_href: "/assets/filler.a1b2c3d4e5f60718.webp", rule_version: PHOTO_RELEVANCE_RULE_VERSION, result: "pass", shows: "syringe" },
        { entry_index: 2, url_path: "/co2", asset_href: "/assets/co2.a1b2c3d4e5f60718.webp", rule_version: PHOTO_RELEVANCE_RULE_VERSION, result: "fail", shows: "a beach runner" },
      ]),
    }],
  ]);
  let thrown: unknown;
  try {
    mergeReviewFindings("net-1", ["site-1"], reviews);
  } catch (error) {
    thrown = error;
  }
  expect((thrown as { code?: string })?.code).toBe("PHOTO_REPAIR_REQUIRED");
  const message = (thrown as Error).message;
  expect(message).toContain("site=site-1");
  expect(message).toContain("entry=2");
  for (const route of ["photo-gate", "--reply done", "--placements", "rebuild", "rendered review"]) {
    expect(message, "halt message must name the re-place route step " + route).toContain(route);
  }
});
