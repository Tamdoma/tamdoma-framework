import { describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

// sitemap-membership-mapper (brief criteria 1-3): map-sitemap-membership.ts
// reads the link export's XML Sitemap rows + internal_all.csv and is the sole
// producer of sitemap-membership findings. See leaf plan.md D1-D9.

const SCRIPT = join(import.meta.dir, "..", "scripts", "map-sitemap-membership.ts");
const G2B = join(import.meta.dir, "..", "kit", "fixtures", "modernmedicalfl-g2b-full");
const EDGES = join(import.meta.dir, "..", "kit", "fixtures", "triage-rule-edges");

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
  orphans: { address: string }[];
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

    // Orphan: the indexable member with Inlinks 0, exactly once, never the bad member.
    expect((section?.orphans ?? []).map((m) => m.address)).toEqual(["https://triage-edges.ref.test/orphan/"]);

    const sm = membershipFindings(doc);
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
