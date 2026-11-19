import { afterAll, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { buildRecordPath } from "./build-record";
import {
  parseReviewEnvelope,
  type P1Result,
  parseSiteReview,
  parseSiteReviewValue,
  parseVarietyFindings,
  type ReviewFinding,
  type ReviewRecordHalt,
  type ReviewResult,
  reviewFreshness,
  reviewFreshnessSync,
  type SiteReview,
  type VarietyFindings,
  siteReviewPath,
  writeSiteReview,
  writeVarietyFindings,
} from "./satellite-review-records";
import {
  SITE_PACKAGE_DIR,
  sitePackageHash,
} from "./site-design";
import { treeHash } from "./tree-hash";

const roots: string[] = [];

const makeSite = (): string => {
  const root = mkdtempSync(join(tmpdir(), "satellite-review-test-"));
  roots.push(root);
  mkdirSync(join(root, "07-build", "dist"), { recursive: true });
  mkdirSync(join(root, "08-review", "capture"), { recursive: true });
  writeFileSync(
    join(root, "07-build", "build-record.json"),
    JSON.stringify({ site_id: "site-1" }) + "\n",
  );
  writeFileSync(
    join(root, "07-build", "dist", "index.html"),
    "<html>dist</html>\n",
  );
  writeFileSync(
    join(root, "08-review", "capture", "manifest.json"),
    JSON.stringify({ site_id: "site-1" }) + "\n",
  );
  return root;
};

const sha256File = (path: string): string =>
  createHash("sha256").update(readFileSync(path)).digest("hex");

const review: SiteReview = {
  _schema_version: "1.0.0",
  site_id: "site-1",
  build_record_hash: "a".repeat(64),
  dist_tree_hash: "b".repeat(64),
  capture_manifest_hash: "c".repeat(64),
  review_session_id: "session-1",
  p1: [
    {
      url_path: "/",
      width: 360,
      state: "default",
      result: "pass",
      evidence: [],
    },
  ],
  result: "pass",
  findings: [],
};

// A failed review carries failed P1 evidence; its recorded hashes must still
// be exercised by the freshness checks.
const failedReview: SiteReview = {
  ...review,
  result: "fail",
  p1: [
    {
      url_path: "/",
      width: 360,
      state: "default",
      result: "fail",
      evidence: [
        { capture_path: "home-360.png", selector: null, note: "overflow" },
      ],
    },
  ],
};

const currentResult = async (
  siteRoot: string,
  result: "pass" | "fail" = "pass",
): Promise<ReviewResult> => ({
  site_id: "site-1",
  result,
  evidence_path: "08-review/site-review.json",
  build_record_hash: sha256File(buildRecordPath(siteRoot)),
  dist_tree_hash: await treeHash(join(siteRoot, "07-build", "dist"), []),
  capture_manifest_hash: sha256File(
    join(siteRoot, "08-review", "capture", "manifest.json"),
  ),
});

const writeJson = (filePath: string, value: unknown): void => {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(value));
};

const halt = async (
  promise: Promise<unknown>,
): Promise<ReviewRecordHalt | null> =>
  promise.then(
    () => null,
    (error: unknown) => error as ReviewRecordHalt,
  );

afterAll(() => {
  roots.forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

test("siteReviewPath returns 08-review/site-review.json under the site root", () => {
  expect(siteReviewPath("/sites/site-1")).toBe(
    "/sites/site-1/08-review/site-review.json",
  );
});

// dcf95e7bf8 removed the assignment finding kind; the unknown-kind
// refusal keeps one case that names the removed kind so a regression
// re-accepting it fails here.
test("parseSiteReviewValue refuses the removed assignment finding kind as unknown", () => {
  const thrown = parseSiteReviewValue.bind(
    null,
    JSON.parse(JSON.stringify({ ...review, findings: [{ kind: "assignment", failure: "x" }] })),
  );
  expect(thrown).toThrow("SITE_REVIEW_INVALID");
  expect(thrown).toThrow("findings[0].kind");
});

test("writeSiteReview and parseSiteReview roundtrip", async () => {
  const siteRoot = makeSite();
  await writeSiteReview(siteRoot, review);
  expect(await parseSiteReview(siteRoot)).toEqual(review);
});

test("parseSiteReview halts SITE_REVIEW_INVALID on a missing field", async () => {
  const siteRoot = makeSite();
  const broken = { ...review } as Record<string, unknown>;
  delete broken.capture_manifest_hash;
  writeJson(siteReviewPath(siteRoot), broken);
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("capture_manifest_hash");
});

test("parseSiteReview accepts a photo finding", async () => {
  const siteRoot = makeSite();
  const photo: ReviewFinding = {
    kind: "photo",
    photos_path: "site-1/06-images/photos.json",
    entry_index: 2,
    failure: "placement mix repeated on site-2",
  };
  writeJson(siteReviewPath(siteRoot), { ...review, findings: [photo] });
  const parsed = await parseSiteReview(siteRoot);
  expect(parsed.findings[0]).toEqual(photo);
});

test("parseSiteReview halts SITE_REVIEW_INVALID on a photo finding with a missing field", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    findings: [{ kind: "photo", photos_path: "site-1/06-images/photos.json" }],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("findings[0].entry_index");
});

test("parseSiteReview halts SITE_REVIEW_INVALID on a photo finding with a non-integer entry_index", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    findings: [
      {
        kind: "photo",
        photos_path: "site-1/06-images/photos.json",
        entry_index: 1.5,
        failure: "x",
      },
    ],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("findings[0].entry_index");
});

test("parseSiteReview halts SITE_REVIEW_INVALID on a photo finding with an empty photos_path", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    findings: [
      {
        kind: "photo",
        photos_path: "",
        entry_index: 0,
        failure: "x",
      },
    ],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("findings[0].photos_path");
});

test("writeSiteReview and parseSiteReview roundtrip a chrome finding", async () => {
  const siteRoot = makeSite();
  const withChrome: SiteReview = {
    ...review,
    result: "fail",
    p1: [
      {
        url_path: "/",
        width: 360,
        state: "default",
        result: "fail",
        evidence: [
          { capture_path: "home-360.png", selector: null, note: "overflow" },
        ],
      },
    ],
    findings: [
      {
        kind: "chrome",
        field: "nav_labels:/services",
        failure: "site-2, home, chrome, home-1440.png: identical nav labels",
      },
    ],
  };
  await writeSiteReview(siteRoot, withChrome);
  expect(await parseSiteReview(siteRoot)).toEqual(withChrome);
});

test("parseSiteReview halts SITE_REVIEW_INVALID on a chrome finding missing field", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    findings: [{ kind: "chrome", failure: "x" }],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("findings[0].field");
});

test("parseSiteReview halts SITE_REVIEW_INVALID on an unknown finding kind", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    findings: [{ kind: "bogus", failure: "x" }],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("findings[0].kind");
});

// The record schema refuses additional properties, so a p2 field that no
// current writer emits is rejected at the write boundary.
test("writeSiteReview refuses a record carrying the removed p2 field", async () => {
  const siteRoot = makeSite();
  const legacy = { ...review, p2: [] };
  await expect(writeSiteReview(siteRoot, legacy as SiteReview)).rejects.toThrow(
    "schema validation failed",
  );
});

test("parseSiteReview rejects a fail with no evidence", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    result: "fail",
    p1: [
      { url_path: "/", width: 360, state: "default", result: "fail", evidence: [] },
    ],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("p1[0].evidence");
});

test("parseSiteReview halts SITE_REVIEW_INVALID on a bad hash", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    build_record_hash: "not-a-hash",
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("build_record_hash");
});

test("reviewFreshness is missing on a null result or absent review file", async () => {
  const siteRoot = makeSite();
  expect(await reviewFreshness(siteRoot, null)).toBe("missing");
  expect(await reviewFreshness(siteRoot, await currentResult(siteRoot))).toBe(
    "missing",
  );
  expect(
    await reviewFreshness(siteRoot, await currentResult(siteRoot, "fail")),
  ).toBe("missing");
  expect(reviewFreshnessSync(siteRoot, null)).toBe("missing");
});

test("reviewFreshness is fresh on a fail result whose hashes all match", async () => {
  const siteRoot = makeSite();
  await writeSiteReview(siteRoot, failedReview);
  const result = await currentResult(siteRoot, "fail");
  expect(await reviewFreshness(siteRoot, result)).toBe("fresh");
  expect(reviewFreshnessSync(siteRoot, result)).toBe("fresh");
});

test("reviewFreshness is stale on a fail result when the dist bytes change", async () => {
  const siteRoot = makeSite();
  await writeSiteReview(siteRoot, failedReview);
  const result = await currentResult(siteRoot, "fail");
  appendFileSync(
    join(siteRoot, "07-build", "dist", "index.html"),
    "<!-- changed -->",
  );
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
  expect(reviewFreshnessSync(siteRoot, result)).toBe("stale");
});

test("reviewFreshness is stale on a fail result when the build record changes", async () => {
  const siteRoot = makeSite();
  await writeSiteReview(siteRoot, failedReview);
  const result = await currentResult(siteRoot, "fail");
  appendFileSync(buildRecordPath(siteRoot), " ");
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
  expect(reviewFreshnessSync(siteRoot, result)).toBe("stale");
});

test("reviewFreshness is stale on a fail result when the capture manifest changes", async () => {
  const siteRoot = makeSite();
  await writeSiteReview(siteRoot, failedReview);
  const result = await currentResult(siteRoot, "fail");
  appendFileSync(
    join(siteRoot, "08-review", "capture", "manifest.json"),
    " ",
  );
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
  expect(reviewFreshnessSync(siteRoot, result)).toBe("stale");
});

test("reviewFreshness is fresh when record, dist and capture hashes match", async () => {
  const siteRoot = makeSite();
  await writeSiteReview(siteRoot, review);
  expect(await reviewFreshness(siteRoot, await currentResult(siteRoot))).toBe(
    "fresh",
  );
});

test("reviewFreshness is stale when the dist bytes change", async () => {
  const siteRoot = makeSite();
  await writeSiteReview(siteRoot, review);
  const result = await currentResult(siteRoot);
  appendFileSync(
    join(siteRoot, "07-build", "dist", "index.html"),
    "<!-- changed -->",
  );
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
});

// Package staleness (dcf95e7bf8): reviewFreshness reads the capture
// manifest's site_package_hash against the live package when the site
// carries one. A packaged site below binds its capture manifest to the
// package hash the real capture writer records.
const makePackagedSite = async (): Promise<string> => {
  const siteRoot = makeSite();
  const packageDir = join(siteRoot, SITE_PACKAGE_DIR);
  mkdirSync(packageDir, { recursive: true });
  writeFileSync(join(packageDir, "site.css"), "body { margin: 0 }\n");
  writeFileSync(
    join(packageDir, "manifest.json"),
    JSON.stringify({
      manifest_version: 2,
      cycle: 1,
      revision: 1,
      repairs_used: 0,
      palette: {},
      templates: {},
      stylesheet: "site.css",
      fonts: [],
      acceptance: null,
    }),
  );
  writeFileSync(
    join(siteRoot, "08-review", "capture", "manifest.json"),
    JSON.stringify({
      site_id: "site-1",
      site_package_hash: await sitePackageHash(siteRoot),
    }) + "\n",
  );
  return siteRoot;
};

test("reviewFreshness is fresh on a packaged site whose capture binds the live package", async () => {
  const siteRoot = await makePackagedSite();
  await writeSiteReview(siteRoot, review);
  expect(await reviewFreshness(siteRoot, await currentResult(siteRoot))).toBe("fresh");
  expect(reviewFreshnessSync(siteRoot, await currentResult(siteRoot))).toBe("fresh");
});

test("reviewFreshness is stale on a packaged site when the package bytes drift", async () => {
  const siteRoot = await makePackagedSite();
  await writeSiteReview(siteRoot, review);
  const result = await currentResult(siteRoot);
  appendFileSync(join(siteRoot, SITE_PACKAGE_DIR, "site.css"), "\n/* drift */");
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
  expect(reviewFreshnessSync(siteRoot, result)).toBe("stale");
});

test("reviewFreshness is stale on a packaged site whose capture binds no package hash", async () => {
  const siteRoot = await makePackagedSite();
  await writeSiteReview(siteRoot, review);
  const manifestPath = join(siteRoot, "08-review", "capture", "manifest.json");
  const live = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, unknown>;
  delete live.site_package_hash;
  writeFileSync(manifestPath, JSON.stringify(live));
  const result = await currentResult(siteRoot);
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
  expect(reviewFreshnessSync(siteRoot, result)).toBe("stale");
});


test("parseSiteReview defaults a missing p1 state to default", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    p1: [{ url_path: "/", width: 360, result: "pass", evidence: [] }],
  });
  const parsed = await parseSiteReview(siteRoot);
  expect(parsed.p1[0].state).toBe("default");
});

test("writeSiteReview and parseSiteReview roundtrip p1 state captures at 390 and 1024", async () => {
  const siteRoot = makeSite();
  const p1: P1Result[] = [
    { url_path: "/", width: 390, state: "menu-open", result: "pass", evidence: [] },
    { url_path: "/", width: 1024, state: "header", result: "pass", evidence: [] },
    { url_path: "/guide", width: 1440, state: "scrolled", result: "pass", evidence: [] },
    { url_path: "/guide", width: 1440, state: "anchor", result: "pass", evidence: [] },
  ];
  await writeSiteReview(siteRoot, { ...review, p1 });
  const parsed = await parseSiteReview(siteRoot);
  expect(parsed.p1.map((entry) => entry.width + ":" + entry.state)).toEqual([
    "390:menu-open",
    "1024:header",
    "1440:scrolled",
    "1440:anchor",
  ]);
});

test("parseSiteReview halts SITE_REVIEW_INVALID on an unknown p1 state", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    p1: [
      {
        url_path: "/",
        width: 360,
        state: "closed",
        result: "pass",
        evidence: [],
      },
    ],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("p1[0].state");
});

test("parseSiteReview halts SITE_REVIEW_INVALID on a width outside the captured set", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    p1: [{ url_path: "/", width: 768, result: "pass", evidence: [] }],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("p1[0].width");
});

test("parseSiteReview halts SITE_REVIEW_INVALID on a menu-open fail with no evidence", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    result: "fail",
    p1: [
      {
        url_path: "/",
        width: 390,
        state: "menu-open",
        result: "fail",
        evidence: [],
      },
    ],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("p1[0].evidence");
});

const envelope = {
  review_results: [
    {
      site_id: "site-1",
      result: "pass",
      evidence_path: "08-review/site-review.json",
      build_record_hash: "a".repeat(64),
      dist_tree_hash: "b".repeat(64),
      capture_manifest_hash: "c".repeat(64),
    },
  ],
  p2_coverage: [
    {
      sites: ["site-1", "site-2"],
      page_kind: "home",
      region: "chrome",
      covered_by: "site-1",
    },
  ],
};

const writeEnvelope = (networkRoot: string, value: unknown): void => {
  writeJson(join(networkRoot, "08-review", "repairs.json"), value);
};

test("parseReviewEnvelope validates only review_results and p2_coverage", async () => {
  const networkRoot = mkdtempSync(join(tmpdir(), "review-envelope-test-"));
  roots.push(networkRoot);
  writeEnvelope(networkRoot, envelope);
  const parsed = await parseReviewEnvelope(networkRoot);
  expect(parsed.review_results[0].site_id).toBe("site-1");
  expect(parsed.p2_coverage[0].sites).toEqual(["site-1", "site-2"]);
});

test("parseReviewEnvelope halts REVIEW_ENVELOPE_INVALID on a bad review_results hash", async () => {
  const networkRoot = mkdtempSync(join(tmpdir(), "review-envelope-test-"));
  roots.push(networkRoot);
  writeEnvelope(networkRoot, {
    review_results: [{ ...envelope.review_results[0], dist_tree_hash: "zz" }],
    p2_coverage: [],
  });
  const failure = await halt(parseReviewEnvelope(networkRoot));
  expect(failure?.code).toBe("REVIEW_ENVELOPE_INVALID");
  expect(failure?.field).toBe("review_results[0].dist_tree_hash");
});

test("parseReviewEnvelope halts REVIEW_ENVELOPE_INVALID on a malformed p2_coverage entry", async () => {
  const networkRoot = mkdtempSync(join(tmpdir(), "review-envelope-test-"));
  roots.push(networkRoot);
  writeEnvelope(networkRoot, {
    review_results: envelope.review_results,
    p2_coverage: [{ ...envelope.p2_coverage[0], region: "sidebar" }],
  });
  const failure = await halt(parseReviewEnvelope(networkRoot));
  expect(failure?.code).toBe("REVIEW_ENVELOPE_INVALID");
  expect(failure?.field).toBe("p2_coverage[0].region");
});

// homepage-photo-subjects-vary criterion 1: the required homepage_photos
// block of variety findings 1.1.0 — the parser refuses a missing block, an
// old 1.0.0 file, a converged call with no group, a group of fewer than two
// sites or naming a site outside the findings, and a blank reason; the
// writer writes the block.
const homeVarietyReasons = {
  composition: "different section stack",
  type: "distinct type pairing",
  colour: "distinct palette",
  imagery: "distinct imagery",
};
const homepageVariety = (homepagePhotos: unknown): Record<string, unknown> => ({
  _schema_version: "1.1.0",
  review_session_id: "rendered-review-r1-b1/network-variety",
  sites: ["site-1", "site-2", "site-3"],
  capture_manifest_hashes: {
    "site-1": "a".repeat(64),
    "site-2": "b".repeat(64),
    "site-3": "c".repeat(64),
  },
  pairs: [
    {
      sites: ["site-1", "site-2"],
      state: "desktop-chrome",
      same_design: false,
      reasons: homeVarietyReasons,
    },
  ],
  homepage_photos: homepagePhotos,
});
const homeSites = [
  { site: "site-1", photos: ["empty treatment room with a reclining chair"] },
  { site: "site-2", photos: ["empty treatment room with a reclining chair"] },
  { site: "site-3", photos: [] },
];
const convergedBlock = {
  sites: homeSites,
  call: "converged",
  reason: "site-1 and site-2 home heroes both show an empty treatment room",
  groups: [{ sites: ["site-1", "site-2"], subject: "empty treatment room with a reclining chair" }],
};

test("parseVarietyFindings accepts and returns a converged homepage_photos block", () => {
  const parsed = parseVarietyFindings(homepageVariety(convergedBlock));
  expect(parsed._schema_version).toBe("1.1.0");
  expect(parsed.homepage_photos).toEqual(convergedBlock);
});

test("parseVarietyFindings accepts a not-converged block with no groups", () => {
  const block = { sites: homeSites, call: "not_converged", reason: "each home page shows a different scene", groups: [] };
  expect(parseVarietyFindings(homepageVariety(block)).homepage_photos).toEqual(block);
});

test("parseVarietyFindings refuses a missing homepage_photos block", () => {
  const { homepage_photos: _dropped, ...withoutBlock } = homepageVariety(convergedBlock);
  expect(() => parseVarietyFindings(withoutBlock)).toThrow(/homepage_photos/);
});

test("parseVarietyFindings refuses an old 1.0.0 file", () => {
  const { homepage_photos: _dropped, ...withoutBlock } = homepageVariety(convergedBlock);
  expect(() => parseVarietyFindings({ ...withoutBlock, _schema_version: "1.0.0" })).toThrow(/_schema_version/);
});

test.each([
  ["a converged call with no group", { ...convergedBlock, groups: [] }],
  ["a group of fewer than two sites", { ...convergedBlock, groups: [{ sites: ["site-1"], subject: "empty treatment room" }] }],
  ["a group naming a site outside the findings", { ...convergedBlock, groups: [{ sites: ["site-1", "site-9"], subject: "empty treatment room" }] }],
  ["a blank reason", { ...convergedBlock, reason: "" }],
  ["a whitespace-only reason", { ...convergedBlock, reason: "   " }],
])("parseVarietyFindings refuses %s", (_label: string, block: Record<string, unknown>) => {
  expect(() => parseVarietyFindings(homepageVariety(block))).toThrow(/homepage_photos/);
});

test("writeVarietyFindings writes the homepage_photos block a fresh parse returns", async () => {
  const root = mkdtempSync(join(tmpdir(), "variety-home-write-"));
  roots.push(root);
  await writeVarietyFindings(root, parseVarietyFindings(homepageVariety(convergedBlock)));
  const written = JSON.parse(readFileSync(join(root, "08-review", "variety-findings.json"), "utf8")) as Record<string, unknown>;
  expect(written.homepage_photos).toEqual(convergedBlock);
  expect(parseVarietyFindings(written).homepage_photos).toEqual(convergedBlock);
});

test("writeVarietyFindings refuses incomplete homepage photo coverage before replacing the record", async () => {
  const root: string = mkdtempSync(join(tmpdir(), "variety-home-write-"));
  roots.push(root);
  const findings: VarietyFindings = parseVarietyFindings(homepageVariety(convergedBlock));
  const file: string = join(root, "08-review", "variety-findings.json");
  await writeVarietyFindings(root, findings);
  const previous: string = readFileSync(file, "utf8");

  const incomplete: VarietyFindings = {
    ...findings,
    homepage_photos: { ...findings.homepage_photos, sites: findings.homepage_photos.sites.slice(0, 1) },
  };
  await expect(writeVarietyFindings(root, incomplete)).rejects.toThrow(/homepage_photos\.sites/);
  expect(readFileSync(file, "utf8")).toBe(previous);
});
