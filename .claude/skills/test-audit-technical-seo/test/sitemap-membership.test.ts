import { describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

// sitemap-membership-mapper: map-sitemap-membership.ts reads the link
// export's XML Sitemap rows + internal_all.csv and is the sole producer of
// sitemap-membership findings. Orphan and link-export-incomplete rules read
// Hyperlink row Sources against crawl Inlinks (built-link-orphans brief
// criteria 8-10).

const SCRIPT = join(import.meta.dir, "..", "scripts", "map-sitemap-membership.ts");
const PREFLIGHT = join(import.meta.dir, "..", "scripts", "check-ingest-input-completeness.ts");
const G2B = join(import.meta.dir, "..", "kit", "fixtures", "modernmedicalfl-g2b-full");
const EDGES = join(import.meta.dir, "..", "kit", "fixtures", "triage-rule-edges");
const ROBERT = join(import.meta.dir, "..", "kit", "fixtures", "internal-all-robert");

interface Findings {
  [key: string]: unknown;
  findings: Record<string, unknown>[];
}

interface SitemapMembership {
  crawl_root: string;
  site: string;
  source_file: string;
  members: string[];
  bad_members: { address: string; facts: string[] }[];
  missing: { address: string }[];
  orphans: { address: string; cause?: "no_inlinks" | "nofollow_only" | "unreachable" }[];
  link_export_incomplete?: { address: string; facts: string[] }[];
  source_robots?: string;
}

const seedFindings = (dir: string, manifestPath: string): string => {
  mkdirSync(join(dir, "deliverable"), { recursive: true });
  const findingsPath = join(dir, "deliverable", "findings.json");
  writeFileSync(findingsPath, `${JSON.stringify({
    site: "https://fixture.ref.test/",
    crawl_manifest: manifestPath,
    findings: [
      { handler: "internal-all", category: "inlinks", shape: "url", address: "https://fixture.ref.test/", evidence: { inlinks: 5 }, source_file: "internal_all.csv" },
      { handler: "sitemaps", category: "sitemap-inventory", shape: "url", address: "https://fixture.ref.test/stale/", evidence: { presence: "listed" }, source_file: "sitemaps_all.csv" },
    ],
  }, null, 2)}\n`, "utf8");
  return findingsPath;
};

const seedBundle = (dir: string, fixture: string): string => {
  const crawlDir = join(dir, "crawl");
  cpSync(fixture, crawlDir, { recursive: true });
  return join(crawlDir, "manifest.json");
};

const run = (manifestPath: string, findingsPath: string): { status: number; stdout: string; stderr: string } => {
  const result = spawnSync("bun", [SCRIPT, "--manifest-path", manifestPath, "--findings-path", findingsPath], { encoding: "utf8" });
  return { status: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
};

const readDoc = (findingsPath: string): Findings & { sitemap_membership?: SitemapMembership } =>
  JSON.parse(readFileSync(findingsPath, "utf8")) as Findings & { sitemap_membership?: SitemapMembership };

const membershipFindings = (doc: Findings): Record<string, unknown>[] =>
  doc.findings.filter((f) => f.category === "sitemap-membership");

const withTemp = (fn: (dir: string) => void): void => {
  const dir = mkdtempSync(join(tmpdir(), "sitemap-membership-"));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

describe("sitemap membership on the committed g2b bundle (criterion 1)", () => {
  test("reports exactly the 57 XML Sitemap destinations, no findings, link-export attribution", () => withTemp((dir) => {
    const manifestPath = seedBundle(dir, G2B);
    const findingsPath = seedFindings(dir, manifestPath);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const summary = JSON.parse(result.stdout) as { outcome: string; members: number; source_file: string };
    expect(summary.outcome).toBe("merged");
    expect(summary.members).toBe(57);
    expect(summary.source_file).toBe("all_inlinks.csv");

    const doc = readDoc(findingsPath);
    const section = doc.sitemap_membership;
    expect(section, "mapper writes a sitemap_membership section").toBeDefined();
    expect(section?.members.length).toBe(57);
    expect(section?.members).toContain("https://modernmedicalfl.com/");
    expect(section?.members).not.toContain("https://modernmedicalfl.com/sitemap.xml");
    expect(section?.source_file).toBe("all_inlinks.csv");
    expect(section?.missing ?? []).toEqual([]);
    expect(section?.bad_members ?? []).toEqual([]);
    expect(section?.orphans ?? []).toEqual([]);

    // sitemap.xml is application/xml in Internal:All — never a missing page.
    const smFindings = membershipFindings(doc);
    expect(smFindings, "all 57 members indexable 200 with inlinks: no findings").toEqual([]);
    // Other handlers' findings survive untouched.
    expect(doc.findings.some((f) => f.handler === "sitemaps")).toBe(true);
    expect(doc.findings.some((f) => f.handler === "internal-all")).toBe(true);
  }));
});

describe("sitemap membership on the triage-rule-edges bundle (criterion 2)", () => {
  const EDGES_MEMBERS = [
    "https://triage-edges.ref.test/",
    "https://triage-edges.ref.test/about/",
    "https://triage-edges.ref.test/bad-member/",
    "https://triage-edges.ref.test/desc155/",
    "https://triage-edges.ref.test/desc156/",
    "https://triage-edges.ref.test/desc160/",
    "https://triage-edges.ref.test/desc161/",
    "https://triage-edges.ref.test/desc170/",
    "https://triage-edges.ref.test/desc69/",
    "https://triage-edges.ref.test/desc70/",
    "https://triage-edges.ref.test/orphan/",
    "https://triage-edges.ref.test/out-of-crawl/",
  ];

  test("members, bad members, missing, orphan-once, exclusions, charset match", () => withTemp((dir) => {
    const manifestPath = seedBundle(dir, EDGES);
    const findingsPath = seedFindings(dir, manifestPath);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const summary = JSON.parse(result.stdout) as { outcome: string; members: number };
    expect(summary.outcome).toBe("merged");

    const doc = readDoc(findingsPath);
    const section = doc.sitemap_membership;
    expect(section).toBeDefined();
    expect([...(section?.members ?? [])].sort()).toEqual([...EDGES_MEMBERS].sort());
    expect(section?.source_file).toBe("all_inlinks.csv");

    // Bad members: non-indexable member + member with no Internal:All row.
    const bad = new Map((section?.bad_members ?? []).map((m) => [m.address, m]));
    expect(bad.size).toBe(2);
    expect(bad.get("https://triage-edges.ref.test/bad-member/")?.facts).toContain("non_indexable_member");
    const outOfCrawl = bad.get("https://triage-edges.ref.test/out-of-crawl/");
    expect(outOfCrawl?.facts).toContain("member_without_internal_row");
    expect(JSON.stringify(outOfCrawl)).toContain("404");
    expect(JSON.stringify(outOfCrawl)).toMatch(/Blocked/i);

    // Missing: indexable text/html nonmembers only — charset-variant content
    // types match; non-indexable and image nonmembers excluded.
    expect((section?.missing ?? []).map((m) => m.address).sort()).toEqual([
      "https://triage-edges.ref.test/missing-charset/",
      "https://triage-edges.ref.test/missing/",
    ]);

    // Orphan: the indexable member whose Hyperlink rows are complete (0 ==
    // Inlinks 0) with no different internal Source, exactly once.
    expect((section?.orphans ?? []).map((m) => m.address)).toEqual(["https://triage-edges.ref.test/orphan/"]);
    expect(section?.orphans?.[0]?.cause, "followed-orphans: the walk leaves it unreached with no non-self row").toBe("no_inlinks");
    expect(section?.source_robots, "committed bundles carry robots columns: the field stays absent").toBeUndefined();

    // Link export incomplete: every member whose Hyperlink row count as
    // Destination is below its crawl Inlinks — the bundle's single row is
    // " / -> /about/ " so / (0<5), /about/ (1<3) and every desc* (0<2) land
    // here, never in orphans and never in findings.
    expect((section?.link_export_incomplete ?? []).map((m) => m.address).sort()).toEqual([
      "https://triage-edges.ref.test/",
      "https://triage-edges.ref.test/about/",
      "https://triage-edges.ref.test/desc155/",
      "https://triage-edges.ref.test/desc156/",
      "https://triage-edges.ref.test/desc160/",
      "https://triage-edges.ref.test/desc161/",
      "https://triage-edges.ref.test/desc170/",
      "https://triage-edges.ref.test/desc69/",
      "https://triage-edges.ref.test/desc70/",
    ].sort());
    const incompleteLeak = (section?.link_export_incomplete ?? []).filter((m) => /orphan|bad-member|out-of-crawl/.test(m.address));
    expect(incompleteLeak).toEqual([]);

    const sm = membershipFindings(doc);
    expect(sm.map((f) => f.address).sort(), "findings only ever come from bad members, missing or orphans").toEqual([
      "https://triage-edges.ref.test/bad-member/",
      "https://triage-edges.ref.test/missing-charset/",
      "https://triage-edges.ref.test/missing/",
      "https://triage-edges.ref.test/orphan/",
      "https://triage-edges.ref.test/out-of-crawl/",
    ].sort());
    const orphanFindings = sm.filter((f) => JSON.stringify(f).includes("/orphan/"));
    expect(orphanFindings.length, "orphan finding emitted once").toBe(1);
    for (const f of sm) {
      expect(f.source_file, "every membership finding cites the link export").toBe("all_inlinks.csv");
      expect(f.handler).toBe("sitemap-membership");
    }
    const orphanOnly = (section?.orphans ?? []).filter((m) => /bad-member|out-of-crawl/.test(m.address));
    expect(orphanOnly).toEqual([]);
    const missingLeak = (section?.missing ?? []).filter((m) => /noindex|asset\.png|bad-member|out-of-crawl|sitemap\.xml/.test(m.address));
    expect(missingLeak).toEqual([]);
  }));

  test("rerunning the mapper is idempotent", () => withTemp((dir) => {
    const manifestPath = seedBundle(dir, EDGES);
    const findingsPath = seedFindings(dir, manifestPath);
    expect(run(manifestPath, findingsPath).status).toBe(0);
    const first = readDoc(findingsPath);
    expect(run(manifestPath, findingsPath).status).toBe(0);
    const second = readDoc(findingsPath);
    expect(second.sitemap_membership).toEqual(first.sitemap_membership);
    expect(membershipFindings(second).length).toBe(membershipFindings(first).length);
  }));
});

describe("sitemap membership data gaps (criterion 3)", () => {
  const expectGap = (dir: string, missingManifestContent: string, raw: Record<string, string>, match: RegExp): void => {
    const crawlDir = join(dir, "crawl");
    mkdirSync(join(crawlDir, "raw"), { recursive: true });
    const manifestPath = join(crawlDir, "manifest.json");
    writeFileSync(manifestPath, missingManifestContent, "utf8");
    for (const [name, content] of Object.entries(raw)) {
      writeFileSync(join(crawlDir, "raw", name), content);
    }
    const findingsPath = seedFindings(dir, manifestPath);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(findingsPath);
    expect(doc.sitemap_membership, "gap writes no membership section").toBeUndefined();
    const gaps = doc.findings.filter((f) => f.category === "data_not_available");
    expect(gaps.length, "exactly one data_not_available finding").toBe(1);
    expect(gaps[0].handler).toBe("sitemap-membership");
    expect(JSON.stringify(gaps[0].evidence)).toMatch(match);
    const urlClaims = doc.findings.filter((f) => f.category === "sitemap-membership" && "address" in f);
    expect(urlClaims, "no per-URL membership finding on the gap path").toEqual([]);
  };

  const CORE_MANIFEST = JSON.stringify({
    site: "https://fixture.ref.test/", site_slug: "fixture-ref-test", export_tier: "core", status: "complete",
    files: [{ name: "internal_all.csv" }],
  }, null, 2);

  const INTERNAL = '"Address","Content Type","Status Code","Indexability","Inlinks"\n"https://fixture.ref.test/","text/html","200","Indexable","5"\n';
  const LINK_HEADER = '"Type","Source","Destination","Size (Bytes)","Alt Text","Anchor","Status Code","Status","Crawlability","Follow","Target","Rel","Path Type","Link Path","Link Position","Link Origin"\n';
  const XML_ROW = '"XML Sitemap","https://fixture.ref.test/sitemap.xml","https://fixture.ref.test/","100","","","200","","Crawlable","true","","","Absolute","","","Sitemap XML"\n';

  test("absent link export at a tier where it is not promised", () => withTemp((dir) => {
    expectGap(dir, CORE_MANIFEST, { "internal_all.csv": INTERNAL }, /all_inlinks|links_all_inlinks/);
  }));

  test("link export without a Type column", () => withTemp((dir) => {
    const noType = LINK_HEADER.replace(/"Type",/, "") + XML_ROW.replace(/"XML Sitemap",/, "");
    expectGap(dir, CORE_MANIFEST, { "internal_all.csv": INTERNAL, "all_inlinks.csv": noType }, /Type/);
  }));

  test("link export with zero XML Sitemap rows", () => withTemp((dir) => {
    const hyperlinks = LINK_HEADER + '"Hyperlink","https://fixture.ref.test/","https://fixture.ref.test/about/","100","","about","200","","Crawlable","true","","","Absolute","","","Body"\n';
    expectGap(dir, CORE_MANIFEST, { "internal_all.csv": INTERNAL, "all_inlinks.csv": hyperlinks }, /XML Sitemap/);
  }));

  test("link export without a Source column", () => withTemp((dir) => {
    const noSource = LINK_HEADER.replace(/"Source",/, '') + XML_ROW.replace(/"https:\/\/fixture\.ref\.test\/sitemap\.xml",/, '');
    expectGap(dir, CORE_MANIFEST, { "internal_all.csv": INTERNAL, "all_inlinks.csv": noSource }, /Source/);
  }));

  test("the links_all_inlinks filename variant is discovered and cited", () => withTemp((dir) => {
    const crawlDir = join(dir, "crawl");
    mkdirSync(join(crawlDir, "raw"), { recursive: true });
    const manifestPath = join(crawlDir, "manifest.json");
    writeFileSync(manifestPath, CORE_MANIFEST, "utf8");
    writeFileSync(join(crawlDir, "raw", "internal_all.csv"), INTERNAL);
    writeFileSync(join(crawlDir, "raw", "links_all_inlinks.csv"), LINK_HEADER + XML_ROW);
    const findingsPath = seedFindings(dir, manifestPath);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(findingsPath);
    expect(doc.sitemap_membership?.members).toEqual(["https://fixture.ref.test/"]);
    expect(doc.sitemap_membership?.source_file).toBe("links_all_inlinks.csv");
  }));
});

describe("sitemap membership link-row orphan rule (built-link-orphans criteria 8-9)", () => {
  // Temp bundle: / links /linked/ once; /self/ links only itself (one plain,
  // one #fragment row); every member is an XML Sitemap destination.
  const MANIFEST = JSON.stringify({
    site: "https://fixture.ref.test/", site_slug: "fixture-ref-test", export_tier: "full", status: "complete",
    files: [{ name: "internal_all.csv" }, { name: "all_inlinks.csv" }],
  }, null, 2);

  const LINK_HEAD = '"Type","Source","Destination","Size (Bytes)","Alt Text","Anchor","Status Code","Status","Crawlability","Follow","Target","Rel","Path Type","Link Path","Link Position","Link Origin"\n';
  const INTERNAL_HEAD = '"Address","Content Type","Status Code","Indexability","Inlinks"\n';

  const linkRow = (source: string, destination: string): string =>
    `"Hyperlink","${source}","${destination}","100","","x","200","","Crawlable","true","","","Absolute","","","Body"\n`;
  const sitemapRow = (destination: string): string =>
    `"XML Sitemap","https://fixture.ref.test/sitemap.xml","${destination}","100","","","200","","Crawlable","true","","","Absolute","","","Sitemap XML"\n`;
  const internalRow = (address: string, inlinks: number): string =>
    `"${address}","text/html","200","Indexable","${inlinks}"\n`;

  const bundle = (dir: string, allInlinks: string, internalAll: string): { manifestPath: string; findingsPath: string } => {
    const crawlDir = join(dir, "crawl");
    mkdirSync(join(crawlDir, "raw"), { recursive: true });
    const manifestPath = join(crawlDir, "manifest.json");
    writeFileSync(manifestPath, MANIFEST, "utf8");
    writeFileSync(join(crawlDir, "raw", "all_inlinks.csv"), allInlinks);
    writeFileSync(join(crawlDir, "raw", "internal_all.csv"), internalAll);
    return { manifestPath, findingsPath: seedFindings(dir, manifestPath) };
  };

  test("a member whose only Hyperlink rows are self-links is an orphan; one row from another internal page is not", () => withTemp((dir) => {
    const allInlinks = LINK_HEAD
      + sitemapRow("https://fixture.ref.test/")
      + sitemapRow("https://fixture.ref.test/self/")
      + sitemapRow("https://fixture.ref.test/linked/")
      + linkRow("https://fixture.ref.test/", "https://fixture.ref.test/linked/")
      + linkRow("https://fixture.ref.test/linked/", "https://fixture.ref.test/")
      + linkRow("https://fixture.ref.test/self/", "https://fixture.ref.test/self/")
      + linkRow("https://fixture.ref.test/self/", "https://fixture.ref.test/self/#details");
    const internalAll = INTERNAL_HEAD
      + internalRow("https://fixture.ref.test/", 1)
      + internalRow("https://fixture.ref.test/self/", 2)
      + internalRow("https://fixture.ref.test/linked/", 1);
    const { manifestPath, findingsPath } = bundle(dir, allInlinks, internalAll);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const section = readDoc(findingsPath).sitemap_membership;
    expect((section?.orphans ?? []).map((m) => m.address)).toEqual(["https://fixture.ref.test/self/"]);
    expect(section?.orphans?.[0]?.cause, "self-links only: no non-self internal row").toBe("no_inlinks");
    expect(section?.link_export_incomplete ?? []).toEqual([]);
    expect(membershipFindings(readDoc(findingsPath)).map((f) => f.address)).toEqual(["https://fixture.ref.test/self/"]);
  }));

  test("a member whose Hyperlink rows fall short of its Inlinks is link export incomplete, never an orphan and never a finding", () => withTemp((dir) => {
    const allInlinks = LINK_HEAD
      + sitemapRow("https://fixture.ref.test/")
      + sitemapRow("https://fixture.ref.test/self/")
      + sitemapRow("https://fixture.ref.test/linked/")
      + linkRow("https://fixture.ref.test/", "https://fixture.ref.test/linked/")
      + linkRow("https://fixture.ref.test/linked/", "https://fixture.ref.test/")
      + linkRow("https://fixture.ref.test/self/", "https://fixture.ref.test/self/")
      + linkRow("https://fixture.ref.test/self/", "https://fixture.ref.test/self/#details");
    const internalAll = INTERNAL_HEAD
      + internalRow("https://fixture.ref.test/", 1)
      + internalRow("https://fixture.ref.test/self/", 5)
      + internalRow("https://fixture.ref.test/linked/", 1);
    const { manifestPath, findingsPath } = bundle(dir, allInlinks, internalAll);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(findingsPath);
    const section = doc.sitemap_membership;
    const incomplete = (section?.link_export_incomplete ?? []).map((m) => m.address);
    expect(incomplete).toEqual(["https://fixture.ref.test/self/"]);
    expect(section?.orphans ?? []).toEqual([]);
    expect(membershipFindings(doc).map((f) => f.address), "incomplete members never emit a findings[] item").toEqual([]);
  }));
});

describe("sitemap membership followed-orphans walk (followed-orphans criteria 1-5)", () => {
  // One synthetic followed.ref.test bundle per file scope: / links /mid/,
  // /mid/ links /post-chain/ and /post-frag/ (fragment row), /post-nofollow/
  // is linked only by a Follow=false row from /, /post-robots/ only from a
  // page whose Meta Robots 1 is noindex,nofollow, and /post-group/ links only
  // /post-group-b/ while that page links back — a pair the walk never reaches.
  const HOME = "https://followed.ref.test/";
  const ROBOTS_HEAD = '"Meta Robots 1","X-Robots-Tag 1"';
  const INTERNAL_HEAD = `"Address","Content Type","Status Code","Indexability","Inlinks",${ROBOTS_HEAD}\n`;
  const LINK_HEAD = '"Type","Source","Destination","Size (Bytes)","Alt Text","Anchor","Status Code","Status","Crawlability","Follow","Target","Rel","Path Type","Link Path","Link Position","Link Origin"\n';

  const manifest = (site: string, tier = "full"): string => JSON.stringify({
    site, site_slug: "followed-ref-test", export_tier: tier, status: "complete",
    files: [{ name: "internal_all.csv" }, { name: "all_inlinks.csv" }],
  }, null, 2);

  const linkRow = (source: string, destination: string, follow = "true"): string =>
    `"Hyperlink","${source}","${destination}","100","","x","200","","Crawlable","${follow}","","","Absolute","","","Body"\n`;
  const sitemapRow = (destination: string): string =>
    `"XML Sitemap","https://followed.ref.test/sitemap.xml","${destination}","100","","","200","","Crawlable","true","","","Absolute","","","Sitemap XML"\n`;
  const internalRow = (address: string, inlinks: number, robots = ""): string =>
    `"${address}","text/html","200","Indexable","${inlinks}","${robots}",""\n`;
  const internalRowNoRobots = (address: string, inlinks: number): string =>
    `"${address}","text/html","200","Indexable","${inlinks}"\n`;

  const bundle = (dir: string, files: Record<string, string>, site = HOME, tier = "full"): { manifestPath: string; findingsPath: string } => {
    const crawlDir = join(dir, "crawl");
    mkdirSync(join(crawlDir, "raw"), { recursive: true });
    const manifestPath = join(crawlDir, "manifest.json");
    writeFileSync(manifestPath, manifest(site, tier), "utf8");
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(join(crawlDir, "raw", name), content, "utf8");
    }
    return { manifestPath, findingsPath: seedFindings(dir, manifestPath) };
  };

  const WALK_LINKS = LINK_HEAD
    + sitemapRow(HOME)
    + sitemapRow("https://followed.ref.test/mid/")
    + sitemapRow("https://followed.ref.test/hub/")
    + sitemapRow("https://followed.ref.test/hub-post/")
    + sitemapRow("https://followed.ref.test/post-chain/")
    + sitemapRow("https://followed.ref.test/post-frag/")
    + sitemapRow("https://followed.ref.test/post-nofollow/")
    + sitemapRow("https://followed.ref.test/post-robots/")
    + sitemapRow("https://followed.ref.test/post-none/")
    + sitemapRow("https://followed.ref.test/post-group/")
    + sitemapRow("https://followed.ref.test/post-indexonly/")
    + linkRow(HOME, "https://followed.ref.test/mid/")
    + linkRow(HOME, "https://followed.ref.test/archive/")
    + linkRow(HOME, "https://followed.ref.test/archive-none/")
    + linkRow(HOME, "https://followed.ref.test/archive-index/")
    + linkRow("https://followed.ref.test/mid/", "https://followed.ref.test/post-chain/")
    + linkRow("https://followed.ref.test/mid/", "https://followed.ref.test/post-frag/#section")
    + linkRow(HOME, "https://followed.ref.test/post-nofollow/", "false")
    + linkRow("https://followed.ref.test/archive/", "https://followed.ref.test/post-robots/")
    + linkRow("https://followed.ref.test/archive-none/", "https://followed.ref.test/post-none/")
    + linkRow("https://followed.ref.test/archive-index/", "https://followed.ref.test/post-indexonly/")
    + linkRow("https://followed.ref.test/post-group/", "https://followed.ref.test/post-group-b/")
    + linkRow("https://followed.ref.test/post-group-b/", "https://followed.ref.test/post-group/");

  const WALK_INTERNAL = INTERNAL_HEAD
    + internalRow(HOME, 2)
    + internalRow("https://followed.ref.test/mid/", 1)
    + internalRow("https://followed.ref.test/hub/", 1)
    + internalRow("https://followed.ref.test/hub-post/", 1)
    + internalRow("https://followed.ref.test/post-chain/", 1)
    + internalRow("https://followed.ref.test/post-frag/", 1)
    + internalRow("https://followed.ref.test/post-nofollow/", 1)
    + internalRow("https://followed.ref.test/post-robots/", 1)
    + internalRow("https://followed.ref.test/post-none/", 1)
    + internalRow("https://followed.ref.test/post-group/", 1)
    + internalRow("https://followed.ref.test/post-indexonly/", 1)
    + internalRow("https://followed.ref.test/archive/", 1, "noindex, nofollow")
    + internalRow("https://followed.ref.test/archive-none/", 1, "none")
    + internalRow("https://followed.ref.test/archive-index/", 1, "noindex")
    + internalRow("https://followed.ref.test/post-group-b/", 1);

  test("a member reached only through a Follow=false row or a nofollow source is sitemap_only_orphan with cause nofollow_only; the group member is unreachable and noindex alone never blocks", () => withTemp((dir) => {
    const { manifestPath, findingsPath } = bundle(dir, { "all_inlinks.csv": WALK_LINKS, "internal_all.csv": WALK_INTERNAL });
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const section = readDoc(findingsPath).sitemap_membership;
    const orphans = new Map((section?.orphans ?? []).map((m) => [m.address, m.cause]));
    expect(orphans).toEqual(new Map([
      ["https://followed.ref.test/post-nofollow/", "nofollow_only"],
      ["https://followed.ref.test/post-robots/", "nofollow_only"],
      ["https://followed.ref.test/post-none/", "nofollow_only"],
      ["https://followed.ref.test/post-group/", "unreachable"],
    ]));
    expect(orphans.has("https://followed.ref.test/post-indexonly/"), "noindex without nofollow keeps the source followable").toBe(false);
  }));

  test("the crawl start, a member behind a followed chain, a member reached via a fragment row, and a member behind a short-export hub are not orphans", () => withTemp((dir) => {
    // /hub/ has one Hyperlink row as Destination but declares Inlinks 3:
    // the export is short, so /hub/ is a walk start and /hub-post/ reaches.
    const links = WALK_LINKS + linkRow("https://followed.ref.test/hub/", "https://followed.ref.test/hub-post/");
    const internal = WALK_INTERNAL.replace(
      '"https://followed.ref.test/hub/","text/html","200","Indexable","1","",""',
      '"https://followed.ref.test/hub/","text/html","200","Indexable","3","",""',
    );
    const { manifestPath, findingsPath } = bundle(dir, { "all_inlinks.csv": links, "internal_all.csv": internal });
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const section = readDoc(findingsPath).sitemap_membership;
    const orphans = (section?.orphans ?? []).map((m) => m.address);
    for (const kept of [HOME, "https://followed.ref.test/mid/", "https://followed.ref.test/post-chain/", "https://followed.ref.test/post-frag/", "https://followed.ref.test/hub/", "https://followed.ref.test/hub-post/"]) {
      expect(orphans, `${kept} is reached or is the crawl start`).not.toContain(kept);
    }
    const incomplete = (section?.link_export_incomplete ?? []).map((m) => m.address);
    expect(incomplete).toContain("https://followed.ref.test/hub/");
  }));

  test("a manifest site without the trailing slash reaches the same result", () => withTemp((dir) => {
    const links = WALK_LINKS + linkRow("https://followed.ref.test/hub/", "https://followed.ref.test/hub-post/");
    const internal = WALK_INTERNAL.replace(
      '"https://followed.ref.test/hub/","text/html","200","Indexable","1","",""',
      '"https://followed.ref.test/hub/","text/html","200","Indexable","3","",""',
    );
    const { manifestPath, findingsPath } = bundle(dir, { "all_inlinks.csv": links, "internal_all.csv": internal }, "https://followed.ref.test");
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const section = readDoc(findingsPath).sitemap_membership;
    const orphans = new Map((section?.orphans ?? []).map((m) => [m.address, m.cause]));
    expect(orphans).toEqual(new Map([
      ["https://followed.ref.test/post-nofollow/", "nofollow_only"],
      ["https://followed.ref.test/post-robots/", "nofollow_only"],
      ["https://followed.ref.test/post-none/", "nofollow_only"],
      ["https://followed.ref.test/post-group/", "unreachable"],
    ]));
  }));

  test("a start matching no internal Address and no redirect source writes the section with empty orphans and one data_not_available finding naming the start", () => withTemp((dir) => {
    const { manifestPath, findingsPath } = bundle(dir, { "all_inlinks.csv": WALK_LINKS, "internal_all.csv": WALK_INTERNAL }, "https://unmatched.ref.test/");
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(findingsPath);
    const section = doc.sitemap_membership;
    expect(section, "partial outcome still writes the section").toBeDefined();
    expect(section?.orphans).toEqual([]);
    expect((section?.members ?? []).length).toBeGreaterThan(0);
    const gaps = doc.findings.filter((f) => f.category === "data_not_available");
    expect(gaps.length, "one data_not_available finding").toBe(1);
    expect(gaps[0].handler).toBe("sitemap-membership");
    expect(JSON.stringify(gaps[0].evidence)).toContain("https://unmatched.ref.test/");
    expect(JSON.stringify(gaps[0].evidence)).toMatch(/crawl start/i);
  }));

  test("a link export without a Follow column writes the section with empty orphans and one data_not_available finding naming Follow and the recovery; the preflight still accepts it", () => withTemp((dir) => {
    const links = WALK_LINKS.split("\n").map((line) => line.replace(/,"(true|false|Follow)",/, ",")).join("\n");
    const { manifestPath, findingsPath } = bundle(dir, { "all_inlinks.csv": links, "internal_all.csv": WALK_INTERNAL });
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(findingsPath);
    const section = doc.sitemap_membership;
    expect(section, "partial outcome still writes the section").toBeDefined();
    expect(section?.orphans).toEqual([]);
    expect(section?.members?.length).toBe(11);
    const gaps = doc.findings.filter((f) => f.category === "data_not_available");
    expect(gaps.length, "one data_not_available finding").toBe(1);
    expect(gaps[0].handler).toBe("sitemap-membership");
    expect(JSON.stringify(gaps[0].evidence)).toContain("Follow");
    expect(JSON.stringify(gaps[0].evidence)).toContain("re-export `Links:All Inlinks`");
  }));

  test("the completeness preflight accepts a full-tier bundle whose link export has no Follow column", () => withTemp((dir) => {
    const crawlDir = join(dir, "crawl");
    cpSync(EDGES, crawlDir, { recursive: true });
    const linksPath = join(crawlDir, "raw", "all_inlinks.csv");
    const links = readFileSync(linksPath, "utf8");
    const noFollow = links.split("\n").map((line) => line.replace(/,"(true|false|Follow)",/, ",")).join("\n");
    writeFileSync(linksPath, noFollow, "utf8");
    const manifestPath = join(crawlDir, "manifest.json");
    const result = spawnSync("bun", [PREFLIGHT, "--manifest-path", manifestPath], { encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('"complete":true');
  }));

  test("with no robots column the section carries source_robots not_captured and sources judge on Follow alone; noindex alone never blocks", () => withTemp((dir) => {
    // The robots columns are stripped: every source page judges on Follow
    // alone, so /post-robots/, /post-none/ and /post-indexonly/ all reach
    // and only the Follow=false case stays an orphan.
    const internal = WALK_INTERNAL
      .split("\n").map((line) => line.startsWith('"Address"') ? '"Address","Content Type","Status Code","Indexability","Inlinks"' : line.replace(/,"[^"]*",""$/, "")).join("\n");
    const { manifestPath, findingsPath } = bundle(dir, { "all_inlinks.csv": WALK_LINKS, "internal_all.csv": internal });
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const section = readDoc(findingsPath).sitemap_membership;
    expect(section?.source_robots).toBe("not_captured");
    const orphans = new Map((section?.orphans ?? []).map((m) => [m.address, m.cause]));
    expect(orphans.get("https://followed.ref.test/post-nofollow/")).toBe("nofollow_only");
    expect(orphans.has("https://followed.ref.test/post-robots/"), "no robots columns: a reached source's row is followable on Follow alone").toBe(false);
    expect(orphans.has("https://followed.ref.test/post-none/"), "no robots columns: none no longer blocks").toBe(false);
  }));

  test("the internal-all-robert bundle keeps its gap finding and writes no section", () => withTemp((dir) => {
    const manifestPath = seedBundle(dir, ROBERT);
    const findingsPath = seedFindings(dir, manifestPath);
    const result = run(manifestPath, findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(findingsPath);
    expect(doc.sitemap_membership).toBeUndefined();
    const gaps = doc.findings.filter((f) => f.category === "data_not_available" && f.handler === "sitemap-membership");
    expect(gaps.length).toBe(1);
    expect(JSON.stringify(gaps[0].evidence)).toMatch(/all_inlinks|links_all_inlinks/);
  }));
});

describe("sitemap membership child sitemap files (sitemap-child-member criteria 1-4)", () => {
  // Hand-written fixtures built inside the test: no index crawl exists on
  // this machine. An index lists its child with the same `Type` value
  // `XML Sitemap` the flat rows use (design: assumed, stated here).
  const HOME = "https://child.ref.test/";
  const INDEX = "https://child.ref.test/sitemap-index.xml";
  const CHILD = "https://child.ref.test/sitemap-child.xml";
  const PAGE = "https://child.ref.test/page/";

  const LINK_HEAD = '"Type","Source","Destination","Size (Bytes)","Alt Text","Anchor","Status Code","Status","Crawlability","Follow","Target","Rel","Path Type","Link Path","Link Position","Link Origin"\n';
  const INTERNAL_HEAD = '"Address","Content Type","Status Code","Indexability","Inlinks"\n';
  const MANIFEST = JSON.stringify({
    site: HOME, site_slug: "child-ref-test", export_tier: "full", status: "complete",
    files: [{ name: "internal_all.csv" }, { name: "all_inlinks.csv" }],
  }, null, 2);

  const sitemapRow = (source: string, destination: string): string =>
    `"XML Sitemap","${source}","${destination}","100","","","200","","Crawlable","true","","","Absolute","","","Sitemap XML"\n`;
  const linkRow = (source: string, destination: string): string =>
    `"Hyperlink","${source}","${destination}","100","","x","200","","Crawlable","true","","","Absolute","","","Body"\n`;
  const internalRow = (address: string, contentType: string, status: string, indexability = "Indexable"): string =>
    `"${address}","${contentType}","${status}","${indexability}","0"\n`;
  // HOME is non-indexable: it seeds the orphan walk as the crawl start but is
  // never a missing_from_sitemap candidate.

  const bundle = (dir: string, links: string, internal: string): { manifestPath: string; findingsPath: string } => {
    const crawlDir = join(dir, "crawl");
    mkdirSync(join(crawlDir, "raw"), { recursive: true });
    const manifestPath = join(crawlDir, "manifest.json");
    writeFileSync(manifestPath, MANIFEST, "utf8");
    writeFileSync(join(crawlDir, "raw", "all_inlinks.csv"), links, "utf8");
    writeFileSync(join(crawlDir, "raw", "internal_all.csv"), internal, "utf8");
    return { manifestPath, findingsPath: seedFindings(dir, manifestPath) };
  };

  const FLAT_LINKS = LINK_HEAD + sitemapRow("https://child.ref.test/sitemap.xml", PAGE);
  const FLAT_INTERNAL = INTERNAL_HEAD + internalRow(HOME, "text/html", "200", "Non-indexable") + internalRow(PAGE, "text/html", "200");

  test("criterion 1: an index listing one child that lists pages gives the same members, bad members and orphans as the flat listing; neither file appears in findings or the section", () => withTemp((dir) => {
    const nested = bundle(join(dir, "nested"),
      LINK_HEAD + sitemapRow(INDEX, CHILD) + sitemapRow(CHILD, PAGE),
      INTERNAL_HEAD + internalRow(HOME, "text/html", "200", "Non-indexable") + internalRow(PAGE, "text/html", "200") + internalRow(INDEX, "application/xml", "200") + internalRow(CHILD, "text/xml", "200"));
    const flat = bundle(join(dir, "flat"), FLAT_LINKS, FLAT_INTERNAL);
    const nestedResult = run(nested.manifestPath, nested.findingsPath);
    expect(nestedResult.status, nestedResult.stderr).toBe(0);
    const flatResult = run(flat.manifestPath, flat.findingsPath);
    expect(flatResult.status, flatResult.stderr).toBe(0);

    const nestedDoc = readDoc(nested.findingsPath);
    const flatDoc = readDoc(flat.findingsPath);
    expect(nestedDoc.sitemap_membership?.members).toEqual(flatDoc.sitemap_membership?.members);
    expect(nestedDoc.sitemap_membership?.bad_members).toEqual(flatDoc.sitemap_membership?.bad_members);
    expect(nestedDoc.sitemap_membership?.orphans).toEqual(flatDoc.sitemap_membership?.orphans);
    expect(nestedDoc.sitemap_membership?.members).toEqual([PAGE]);
    expect(membershipFindings(nestedDoc)).toEqual(membershipFindings(flatDoc));
    expect(JSON.stringify(nestedDoc.sitemap_membership)).not.toContain("sitemap-index.xml");
    expect(JSON.stringify(nestedDoc.sitemap_membership)).not.toContain("sitemap-child.xml");
    expect(JSON.stringify(nestedDoc.findings)).not.toContain("sitemap-index.xml");
    expect(JSON.stringify(nestedDoc.findings)).not.toContain("sitemap-child.xml");
    expect(JSON.stringify(nestedDoc.sitemap_membership)).not.toContain("missing_from_sitemap");
  }));

  test("criterion 1 orphan parity: a page the walk never reaches is sitemap_only_orphan under the index exactly as under the flat listing", () => withTemp((dir) => {
    const nested = bundle(join(dir, "nested"),
      LINK_HEAD + sitemapRow(INDEX, CHILD) + sitemapRow(CHILD, PAGE),
      INTERNAL_HEAD + internalRow(HOME, "text/html", "200", "Non-indexable") + internalRow(PAGE, "text/html", "200") + internalRow(INDEX, "application/xml", "200") + internalRow(CHILD, "text/xml", "200"));
    const flat = bundle(join(dir, "flat"), FLAT_LINKS, FLAT_INTERNAL);
    run(nested.manifestPath, nested.findingsPath);
    run(flat.manifestPath, flat.findingsPath);
    const nestedOrphans = readDoc(nested.findingsPath).sitemap_membership?.orphans;
    const flatOrphans = readDoc(flat.findingsPath).sitemap_membership?.orphans;
    expect(nestedOrphans).toEqual(flatOrphans);
    expect(nestedOrphans?.map((o) => [o.address, o.cause])).toEqual([[PAGE, "no_inlinks"]]);
  }));

  test("criterion 1: a top-level sitemap index reported as HTML is excluded from missing pages", () => withTemp((dir) => {
    const nested = bundle(dir,
      LINK_HEAD + sitemapRow(INDEX, CHILD) + sitemapRow(CHILD, PAGE),
      FLAT_INTERNAL + internalRow(INDEX, "text/html", "200") + internalRow(CHILD, "text/xml", "200"));
    const result = run(nested.manifestPath, nested.findingsPath);
    expect(result.status, result.stderr).toBe(0);

    const doc = readDoc(nested.findingsPath);
    expect(doc.sitemap_membership?.missing).toEqual([]);
    expect(membershipFindings(doc).map((finding) => finding.address)).not.toContain(INDEX);
  }));

  test("criterion 2: an index listing an index listing a child drops both index and child files — the mid index is text/html 200, so only the source rule drops it", () => withTemp((dir) => {
    const MID = "https://child.ref.test/sitemap-mid.xml";
    const nested = bundle(dir,
      LINK_HEAD + sitemapRow(INDEX, MID) + sitemapRow(MID, CHILD) + sitemapRow(CHILD, PAGE),
      INTERNAL_HEAD + internalRow(HOME, "text/html", "200", "Non-indexable") + internalRow(PAGE, "text/html", "200") + internalRow(INDEX, "application/xml", "200") + internalRow(MID, "text/html", "200") + internalRow(CHILD, "text/xml", "200"));
    const result = run(nested.manifestPath, nested.findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(nested.findingsPath);
    expect(doc.sitemap_membership?.members).toEqual([PAGE]);
    expect(doc.sitemap_membership?.bad_members ?? []).toEqual([]);
    expect(JSON.stringify(doc.sitemap_membership)).not.toContain(".xml");
    expect(JSON.stringify(doc.findings)).not.toContain(".xml");
  }));

  test("criterion 3: a child sitemap listing no pages with a non-200 status stays non_200_member for an XML or an HTML media type; a listing source is excluded whatever its status", () => withTemp((dir) => {
    const XML_CHILD = "https://child.ref.test/sitemap-xml404.xml";
    const HTML_CHILD = "https://child.ref.test/sitemap-html404.xml";
    const DEAD_INDEX = "https://child.ref.test/sitemap-dead.xml";
    const nested = bundle(dir,
      LINK_HEAD
        + sitemapRow(INDEX, XML_CHILD)
        + sitemapRow(INDEX, HTML_CHILD)
        + sitemapRow(INDEX, DEAD_INDEX)
        + sitemapRow(DEAD_INDEX, PAGE),
      INTERNAL_HEAD
        + internalRow(HOME, "text/html", "200", "Non-indexable")
        + internalRow(PAGE, "text/html", "200")
        + internalRow(INDEX, "application/xml", "200")
        + internalRow(XML_CHILD, "application/xml", "404")
        + internalRow(HTML_CHILD, "text/html", "404")
        + internalRow(DEAD_INDEX, "application/xml", "404"));
    const result = run(nested.manifestPath, nested.findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(nested.findingsPath);
    const bad = new Map((doc.sitemap_membership?.bad_members ?? []).map((m) => [m.address, m]));
    expect(bad.size).toBe(2);
    expect(bad.get(XML_CHILD)?.facts).toContain("non_200_member");
    expect(bad.get(HTML_CHILD)?.facts).toContain("non_200_member");
    // DEAD_INDEX lists /page/, so the source rule read it: it is excluded
    // even though its own Internal:All row is 404.
    expect(JSON.stringify(doc.sitemap_membership)).not.toContain("sitemap-dead.xml");
    expect(JSON.stringify(doc.findings)).not.toContain("sitemap-dead.xml");
    // bad members remain members; only the listing source was removed.
    expect(doc.sitemap_membership?.members).toEqual([PAGE, HTML_CHILD, XML_CHILD].sort());
  }));

  test("criterion 4: an index whose children list no pages writes no missing finding and one data_not_available gap naming only sitemap files", () => withTemp((dir) => {
    const CHARSET_CHILD = "https://child.ref.test/sitemap-charset.xml";
    const nested = bundle(dir,
      LINK_HEAD + sitemapRow(INDEX, CHARSET_CHILD),
      INTERNAL_HEAD + internalRow(INDEX, "application/xml", "200") + internalRow(CHARSET_CHILD, "Application/XML; charset=utf-8", "200"));
    const result = run(nested.manifestPath, nested.findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(nested.findingsPath);
    expect(doc.sitemap_membership, "only sitemap files were listed: no section").toBeUndefined();
    expect(doc.findings.some((f) => JSON.stringify(f).includes("missing_from_sitemap"))).toBe(false);
    const gaps = doc.findings.filter((f) => f.category === "data_not_available");
    expect(gaps.length, "exactly one data_not_available finding").toBe(1);
    expect(gaps[0].handler).toBe("sitemap-membership");
    const evidence = gaps[0].evidence as { missing?: string[]; recovery?: string };
    expect(evidence.missing).toEqual(["XML Sitemap page rows"]);
    expect(evidence.recovery).toBe("the sitemap lists only sitemap files; check that each child sitemap lists pages");
  }));

  test("stated limits: a listed child that lists nothing stays a member — no Internal:All row keeps member_without_internal_row and a non-XML 200 type stays a plain member", () => withTemp((dir) => {
    const NO_ROW_CHILD = "https://child.ref.test/sitemap-norow.xml";
    const EMPTY_CHILD = "https://child.ref.test/sitemap-empty.html";
    const nested = bundle(dir,
      LINK_HEAD + sitemapRow(INDEX, NO_ROW_CHILD) + sitemapRow(INDEX, EMPTY_CHILD),
      INTERNAL_HEAD + internalRow(HOME, "text/html", "200", "Non-indexable") + internalRow(INDEX, "application/xml", "200") + internalRow(EMPTY_CHILD, "text/html", "200"));
    const result = run(nested.manifestPath, nested.findingsPath);
    expect(result.status, result.stderr).toBe(0);
    const doc = readDoc(nested.findingsPath);
    // EMPTY_CHILD was never a Source of XML Sitemap rows and is not an
    // XML-typed 200: the member rule keeps it. NO_ROW_CHILD likewise stays,
    // surfacing as member_without_internal_row. INDEX drops by both rules.
    expect(doc.sitemap_membership?.members).toEqual([EMPTY_CHILD, NO_ROW_CHILD]);
    const bad = new Map((doc.sitemap_membership?.bad_members ?? []).map((m) => [m.address, m]));
    expect(bad.size).toBe(1);
    expect(bad.get(NO_ROW_CHILD)?.facts).toContain("member_without_internal_row");
    expect(JSON.stringify(doc.sitemap_membership)).not.toContain("sitemap-index.xml");
    expect(doc.findings.filter((f) => f.category === "data_not_available")).toEqual([]);
    // EMPTY_CHILD stays a member and, having no inlinks and no walk reach,
    // is a sitemap_only_orphan finding — membership kept it, the orphan rule
    // judges it. NO_ROW_CHILD emits its member_without_internal_row finding.
    expect(doc.sitemap_membership?.orphans?.map((o) => [o.address, o.cause])).toEqual([[EMPTY_CHILD, "no_inlinks"]]);
    expect(membershipFindings(doc).map((f) => f.address).sort()).toEqual([EMPTY_CHILD, NO_ROW_CHILD].sort());
  }));
});
