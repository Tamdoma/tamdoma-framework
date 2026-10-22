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
  type ReviewFinding,
  type ReviewRecordHalt,
  type ReviewResult,
  reviewFreshness,
  reviewFreshnessSync,
  type SiteReview,
  siteReviewPath,
  writeSiteReview,
} from "./satellite-review-records";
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
  p2: [
    {
      page_kind: "home",
      region: "chrome",
      result: "pass",
      compared_with: [],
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

// ---------------------------------------------------------------------------
// review-profile-teeth: a judged look-alike fail is an assignment finding
// carrying profile {peer, page_kind, region, capture_path, peer_capture_path}.
// Every field is required and the tuple must name a failed p2 entry that
// compared against that peer; anything less refuses SITE_REVIEW_INVALID
// naming findings[i].profile.<field>.
// ---------------------------------------------------------------------------

const profileP2 = (result: "pass" | "fail") => ({
  page_kind: "home" as const,
  region: "main" as const,
  result,
  compared_with: [{ site_id: "site-2", capture_manifest_hash: "d".repeat(64) }],
  evidence: [
    { capture_path: "08-review/capture/home-1440.png", selector: null, note: "same page" },
  ],
});

const profileFinding = (profile: Record<string, unknown>): ReviewFinding => ({
  kind: "assignment",
  slots: {},
  failure: "home looks identical to site-2",
  profile,
} as unknown as ReviewFinding);

const judgedReview = (finding: ReviewFinding, p2Result: "pass" | "fail" = "fail"): SiteReview => ({
  ...review,
  result: "fail",
  p2: [profileP2(p2Result)],
  findings: [finding],
});

test("parseSiteReviewValue accepts an assignment finding carrying a complete profile", () => {
  const parsed = parseSiteReviewValue(
    JSON.parse(
      JSON.stringify(
        judgedReview(
          profileFinding({
            peer: "site-2",
            page_kind: "home",
            region: "main",
            capture_path: "08-review/capture/home-1440.png",
            peer_capture_path: "site-2/08-review/capture/home-1440.png",
          }),
        ),
      ),
    ),
  );
  const finding = parsed.findings[0] as Extract<ReviewFinding, { kind: "assignment" }>;
  expect(finding.profile).toEqual({
    peer: "site-2",
    page_kind: "home",
    region: "main",
    capture_path: "08-review/capture/home-1440.png",
    peer_capture_path: "site-2/08-review/capture/home-1440.png",
  });
});

test.each([
  ["peer", { page_kind: "home", region: "main", capture_path: "a.png", peer_capture_path: "b.png" }, "peer"],
  ["page_kind", { peer: "site-2", region: "main", capture_path: "a.png", peer_capture_path: "b.png" }, "page_kind"],
  ["region", { peer: "site-2", page_kind: "home", capture_path: "a.png", peer_capture_path: "b.png" }, "region"],
  ["capture_path", { peer: "site-2", page_kind: "home", region: "main", peer_capture_path: "b.png" }, "capture_path"],
  ["peer_capture_path", { peer: "site-2", page_kind: "home", region: "main", capture_path: "a.png" }, "peer_capture_path"],
  ["a bad region", { peer: "site-2", page_kind: "home", region: "body", capture_path: "a.png", peer_capture_path: "b.png" }, "region"],
  ["a non-record profile", "site-2", "profile"],
])("parseSiteReviewValue refuses a judged fail missing or invalid in %s", (_label, profile, field) => {
  const thrown = parseSiteReviewValue.bind(
    null,
    JSON.parse(JSON.stringify(judgedReview(profileFinding(profile as unknown as Record<string, unknown>)))),
  );
  expect(thrown).toThrow("SITE_REVIEW_INVALID");
  expect(thrown).toThrow("findings[0].profile");
  expect(thrown).toThrow(field);
});

test("parseSiteReviewValue refuses a profile finding naming no failed p2 entry", () => {
  const profile = {
    peer: "site-2",
    page_kind: "home",
    region: "main",
    capture_path: "a.png",
    peer_capture_path: "b.png",
  };
  // p2 entry passes: the judged fail the finding claims is absent.
  expect(() =>
    parseSiteReviewValue(JSON.parse(JSON.stringify(judgedReview(profileFinding(profile), "pass")))),
  ).toThrow("SITE_REVIEW_INVALID");
  // p2 fails the tuple but against a different peer.
  const wrongPeer = judgedReview(profileFinding(profile));
  wrongPeer.p2[0].compared_with = [{ site_id: "site-9", capture_manifest_hash: "e".repeat(64) }];
  expect(() => parseSiteReviewValue(JSON.parse(JSON.stringify(wrongPeer)))).toThrow(
    "SITE_REVIEW_INVALID",
  );
});

test("writeSiteReview round-trips a profile finding through parseSiteReview", async () => {
  const root = makeSite();
  await writeSiteReview(root, judgedReview(profileFinding({
    peer: "site-2",
    page_kind: "home",
    region: "main",
    capture_path: "a.png",
    peer_capture_path: "b.png",
  })));
  const parsed = await parseSiteReview(root);
  expect((parsed.findings[0] as Extract<ReviewFinding, { kind: "assignment" }>).profile?.peer).toBe(
    "site-2",
  );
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

test("parseSiteReview halts SITE_REVIEW_INVALID on an unknown page_kind", async () => {
  const siteRoot = makeSite();
  writeJson(siteReviewPath(siteRoot), {
    ...review,
    p2: [{ ...review.p2[0], page_kind: "not_a_kind" }],
  });
  const failure = await halt(parseSiteReview(siteRoot));
  expect(failure?.code).toBe("SITE_REVIEW_INVALID");
  expect(failure?.field).toBe("p2[0].page_kind");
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

// Peer freshness: sites are siblings under one network root and a review's
// p2[].compared_with records each peer's capture manifest hash.
const makeNetwork = (siteIds: string[]): { networkRoot: string; siteRoots: Map<string, string> } => {
  const networkRoot = mkdtempSync(join(tmpdir(), "satellite-review-net-"));
  roots.push(networkRoot);
  const siteRoots = new Map<string, string>();
  for (const siteId of siteIds) {
    const siteRoot = join(networkRoot, siteId);
    mkdirSync(join(siteRoot, "07-build", "dist"), { recursive: true });
    mkdirSync(join(siteRoot, "08-review", "capture"), { recursive: true });
    writeFileSync(
      join(siteRoot, "07-build", "build-record.json"),
      JSON.stringify({ site_id: siteId }) + "\n",
    );
    writeFileSync(
      join(siteRoot, "07-build", "dist", "index.html"),
      `<html>${siteId}</html>\n`,
    );
    writeFileSync(
      join(siteRoot, "08-review", "capture", "manifest.json"),
      JSON.stringify({ site_id: siteId }) + "\n",
    );
    siteRoots.set(siteId, siteRoot);
  }
  return { networkRoot, siteRoots };
};

const reviewComparing = (
  networkRoot: string,
  siteId: string,
  peerIds: string[],
): SiteReview => ({
  ...review,
  site_id: siteId,
  p2: [
    {
      page_kind: "home",
      region: "chrome",
      result: "pass",
      compared_with: peerIds.map((peerId) => ({
        site_id: peerId,
        capture_manifest_hash: sha256File(
          join(networkRoot, peerId, "08-review", "capture", "manifest.json"),
        ),
      })),
      evidence: [],
    },
  ],
});

const failedReviewComparing = (
  networkRoot: string,
  siteId: string,
  peerIds: string[],
): SiteReview => ({
  ...reviewComparing(networkRoot, siteId, peerIds),
  result: "fail",
  p1: failedReview.p1,
});

test("reviewFreshness is fresh when compared peer manifest hashes match", async () => {
  const { networkRoot, siteRoots } = makeNetwork(["site-1", "site-2"]);
  const siteRoot = siteRoots.get("site-1")!;
  await writeSiteReview(siteRoot, reviewComparing(networkRoot, "site-1", ["site-2"]));
  expect(await reviewFreshness(siteRoot, await currentResult(siteRoot))).toBe("fresh");
  expect(reviewFreshnessSync(siteRoot, await currentResult(siteRoot))).toBe("fresh");
});

test("reviewFreshness is stale when a compared peer's capture manifest changed", async () => {
  const { networkRoot, siteRoots } = makeNetwork(["site-1", "site-2"]);
  const siteRoot = siteRoots.get("site-1")!;
  await writeSiteReview(siteRoot, reviewComparing(networkRoot, "site-1", ["site-2"]));
  const result = await currentResult(siteRoot);
  appendFileSync(
    join(networkRoot, "site-2", "08-review", "capture", "manifest.json"),
    " ",
  );
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
  expect(reviewFreshnessSync(siteRoot, result)).toBe("stale");
});

test("reviewFreshness is stale when a compared peer manifest is missing", async () => {
  const { networkRoot, siteRoots } = makeNetwork(["site-1", "site-2"]);
  const siteRoot = siteRoots.get("site-1")!;
  await writeSiteReview(siteRoot, reviewComparing(networkRoot, "site-1", ["site-2"]));
  const result = await currentResult(siteRoot);
  rmSync(join(networkRoot, "site-2", "08-review", "capture", "manifest.json"));
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
});

test("reviewFreshness is stale on a fail result when a compared peer manifest changes or is missing", async () => {
  const { networkRoot, siteRoots } = makeNetwork(["site-1", "site-2"]);
  const siteRoot = siteRoots.get("site-1")!;
  await writeSiteReview(
    siteRoot,
    failedReviewComparing(networkRoot, "site-1", ["site-2"]),
  );
  const result = await currentResult(siteRoot, "fail");
  appendFileSync(
    join(networkRoot, "site-2", "08-review", "capture", "manifest.json"),
    " ",
  );
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
  expect(reviewFreshnessSync(siteRoot, result)).toBe("stale");
  const peerManifest = join(
    networkRoot,
    "site-2",
    "08-review",
    "capture",
    "manifest.json",
  );
  const bytes = readFileSync(peerManifest);
  rmSync(peerManifest);
  expect(await reviewFreshness(siteRoot, result)).toBe("stale");
  expect(reviewFreshnessSync(siteRoot, result)).toBe("stale");
  writeFileSync(peerManifest, bytes);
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
