import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Pre-spine agent-stage proof (standing design): a leaf that changes
// spider-findings-ingest's instructions runs one real claude -p session of
// that stage through a consumer of this lane's committed tree and commits
// the session record plus stage outputs. The capture script is
// scripts/capture-page-inventory-ingest.ts; the recording lands at
// kit/fixtures/recordings/technical-page-inventory/.

const RECORDING = join(import.meta.dir, "..", "kit", "fixtures", "recordings", "technical-page-inventory");
const G2B_RECORDING = join(import.meta.dir, "..", "kit", "fixtures", "recordings", "modernmedicalfl-g2b-full");
const G2B_INPUT = join(import.meta.dir, "..", "kit", "fixtures", "modernmedicalfl-g2b-full");

const readJson = (path: string): Record<string, unknown> =>
  JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;

const sessionPath = join(RECORDING, "01-ingest", "session.json");
const findingsPath = join(RECORDING, "01-ingest", "output", "findings.json");
const metaPath = join(RECORDING, "meta.json");

describe("recorded ingest session (replay)", () => {
  test("the recording is committed and names its provenance", () => {
    expect(
      existsSync(metaPath),
      "MISSING_PREREQ(technical-page-inventory recording): kit/fixtures/recordings/technical-page-inventory/meta.json absent. Capture with: bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts",
    ).toBe(true);
    const meta = readJson(metaPath);
    expect(meta.capture_command).toBe("bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts");
    expect(typeof meta.source_revision).toBe("string");
    expect(typeof meta.recorded_at).toBe("string");
  });

  test("the session dispatched exactly one test-audit-technical-seo call", () => {
    expect(existsSync(sessionPath), "MISSING_PREREQ: recordings/technical-page-inventory/01-ingest/session.json absent; run the capture script").toBe(true);
    const session = readJson(sessionPath);
    const dispatches = session.dispatches as { skill: string }[];
    expect(dispatches.length).toBe(1);
    expect(dispatches[0].skill).toBe("test-audit-technical-seo");
  });

  test("the stage's findings.json carries page_inventory from the recorded scrubbed crawl", () => {
    expect(existsSync(findingsPath), "MISSING_PREREQ: recordings/technical-page-inventory/01-ingest/output/findings.json absent; run the capture script").toBe(true);
    const findings = readJson(findingsPath) as {
      findings: { category?: string; handler?: string }[];
      page_inventory?: { manifest_status: string; source_file: string; pages: { address: string }[] };
    };
    expect(Array.isArray(findings.findings)).toBe(true);
    const inventory = findings.page_inventory;
    expect(inventory, "recorded stage output lacks root page_inventory").toBeDefined();
    expect(inventory?.manifest_status).toBe("complete");
    expect(inventory?.source_file).toBe("internal_all.csv");
    expect(inventory?.pages.length).toBe(425);
    expect(inventory?.pages[0].address.startsWith("https://page-inventory.ref.test/")).toBe(true);
  });
});

// export-ingest criterion 2/3/5: one real claude -p ingest-stage session on the
// complete 24.3 G2b bundle (run 2026-10-18T11-03-29Z-d91f1b47), committed
// beside the page-inventory recording. Asserts the new handler coverage: the
// five security missing-header filters, image dimensions without alt-text
// conclusions, quoted rel columns, and near-duplicate unavailability notes.
describe("recorded ingest session on the full-tier G2b bundle (replay)", () => {
  const sessionPath = join(G2B_RECORDING, "01-ingest", "session.json");
  const findingsPath = join(G2B_RECORDING, "01-ingest", "output", "findings.json");
  const metaPath = join(G2B_RECORDING, "meta.json");

  test("the G2b recording is committed and names its provenance", () => {
    expect(
      existsSync(metaPath),
      "MISSING_PREREQ(modernmedicalfl-g2b-full recording): run bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts --manifest <fixture manifest> --dest <recordings dir>",
    ).toBe(true);
    const meta = readJson(metaPath) as { capture_command?: string; case?: string; source_revision?: string; recorded_at?: string };
    expect(meta.capture_command).toContain("--manifest");
    expect(meta.capture_command).toContain("--dest");
    expect(meta.case).toBe("modernmedicalfl-g2b-full");
    expect(typeof meta.source_revision).toBe("string");
    expect(typeof meta.recorded_at).toBe("string");
  });

  test("the session dispatched exactly one test-audit-technical-seo call", () => {
    expect(existsSync(sessionPath), "MISSING_PREREQ: G2b session.json absent; run the capture driver").toBe(true);
    const session = readJson(sessionPath);
    const dispatches = session.dispatches as { skill: string }[];
    expect(dispatches.length).toBe(1);
    expect(dispatches[0].skill).toBe("test-audit-technical-seo");
  });

  test("ingest completed: findings.json exists and is a successful pack", () => {
    expect(existsSync(findingsPath), "MISSING_PREREQ: G2b findings.json absent; the preflight stop must not have fired").toBe(true);
    const findings = readJson(findingsPath) as { findings?: unknown[] };
    expect(Array.isArray(findings.findings)).toBe(true);
  });

  test("security-header findings: one per missing-CSP row, none from header-only files", () => {
    const findings = readJson(findingsPath) as {
      findings: { category?: string; source_file?: string; evidence?: unknown }[];
    };
    const security = (findings.findings ?? []).filter((f) => f.category === "security-header");
    const cspRows = 152; // security_missing_contentsecuritypolicy_header.csv data rows in the G2b run
    const csp = security.filter((f) => f.source_file === "security_missing_contentsecuritypolicy_header.csv");
    expect(csp.length, "one security-header finding per missing-CSP address").toBe(cspRows);
    for (const f of csp) {
      expect(JSON.stringify(f.evidence)).toContain("Missing Content-Security-Policy");
    }
    for (const headerOnly of [
      "security_missing_hsts_header.csv",
      "security_missing_xcontenttypeoptions_header.csv",
      "security_missing_xframeoptions_header.csv",
      "security_missing_secure_referrerpolicy_header.csv",
    ]) {
      const hits = security.filter((f) => f.source_file === headerOnly);
      expect(hits.length, `header-only ${headerOnly} is zero matches, not findings`).toBe(0);
    }
    const gaps = (findings.findings ?? []).filter(
      (f) => f.category === "data_not_available" && String(f.source_file ?? "").startsWith("security_missing_"),
    );
    expect(gaps.length).toBe(0);
  });

  test("images_all drives image-asset findings with the Dimensions column and no alt-text conclusions", () => {
    const findings = readJson(findingsPath) as {
      findings: { category?: string; source_file?: string; evidence?: Record<string, unknown> }[];
    };
    const all = findings.findings ?? [];
    const fromImagesAll = all.filter((f) => f.source_file === "images_all.csv");
    const asset = fromImagesAll.filter((f) => f.category === "image-asset");
    expect(asset.length, "images_all.csv should yield image-asset facts").toBeGreaterThan(0);
    expect(
      asset.every((f) => f.evidence !== undefined && "dimensions" in f.evidence),
      "image-asset findings carry the real 24.3 Dimensions column value",
    ).toBe(true);
    const alt = fromImagesAll.filter((f) => f.category === "image-alt");
    expect(alt.length, "alt-text conclusions stay with images_missing_alt_text.csv").toBe(0);
  });

  test("pagination_all was read through the handler; empty rel columns yield no findings, not a gap", () => {
    const findings = readJson(findingsPath) as {
      findings: { category?: string; source_file?: string; handler?: string }[];
    };
    const all = findings.findings ?? [];
    const paginationGaps = all.filter(
      (f) =>
        (f.category === "data_not_available" || f.category === "unrecognized-export") &&
        String(f.source_file ?? "") === "pagination_all.csv",
    );
    expect(paginationGaps, "pagination_all.csv is a handled file, present or empty it is never a gap").toEqual([]);
    // The G2b crawl has zero rel=next/prev values (0/57 rows), so correct
    // extraction emits no pagination findings; prove the file was actually
    // read through the recorded transcript rather than skipped.
    const transcript = readFileSync(join(G2B_RECORDING, "01-ingest", "transcript-child.jsonl"), "utf8");
    expect(transcript.includes("pagination_all.csv"), "child transcript shows pagination_all.csv was read").toBe(true);
  });

  test("empty near-duplicate cells are unavailable measurements, not defects", () => {
    const findings = readJson(findingsPath) as {
      findings: { category?: string; evidence?: Record<string, unknown> }[];
    };
    const all = findings.findings ?? [];
    const notes = all.filter((f) => {
      const unavailable = (f.evidence?.unavailable_columns ?? []) as string[];
      return Array.isArray(unavailable) && unavailable.includes("No. Near Duplicates");
    });
    expect(
      notes.length,
      "a coverage note names No. Near Duplicates as an unavailable measurement",
    ).toBeGreaterThan(0);
    const zeroDefects = all.filter(
      (f) => f.category === "content-quality" && JSON.stringify(f.evidence ?? {}).toLowerCase().includes("near duplicat") && !("unavailable_columns" in (f.evidence ?? {})),
    );
    expect(zeroDefects, "empty cells are never counted as defects").toEqual([]);
  });

  test("no data_not_available names the full-tier promised handlers", () => {
    const findings = readJson(findingsPath) as {
      findings: { category?: string; handler?: string }[];
    };
    const gaps = (findings.findings ?? []).filter((f) => f.category === "data_not_available");
    const promised = ["images-all", "content", "pagination", "javascript", "security-missing-header"];
    const bad = gaps.filter((g) => promised.includes(String(g.handler)));
    expect(bad).toEqual([]);
  });
});

// triage-rule-table criterion 4: one real claude -p analysis-stage session on
// the hand-written triage-rule-edges bundle (one sitemap-only orphan indexable
// URL and descriptions of 155/156/160/161/170/69/70 chars), replayed from the
// committed recording. Asserts the merged rule table's behavior: the orphan is
// one sitemap-membership warning item, in-range lengths emit no length
// finding, and out-of-range lengths are warning + review-needed.
const EDGES_RECORDING = join(import.meta.dir, "..", "kit", "fixtures", "recordings", "triage-rule-edges");

interface PlanBlock {
  section: string;
  text: string;
}

// Split remediation-plan.md into its headed item blocks, each tagged with the
// enclosing ## section so severity can be read from the plan's own structure.
const planBlocks = (plan: string): PlanBlock[] => {
  const blocks: PlanBlock[] = [];
  let section = "";
  let current: PlanBlock | null = null;
  for (const line of plan.split(/\r?\n/)) {
    const h2 = line.match(/^## (.+)/);
    if (h2) {
      section = h2[1];
      if (current) { blocks.push(current); current = null; }
      continue;
    }
    if (line.startsWith("###")) {
      if (current) blocks.push(current);
      current = { section, text: line };
      continue;
    }
    if (current) current.text += "\n" + line;
  }
  if (current) blocks.push(current);
  return blocks;
};

describe("recorded ingest+triage session on the triage-rule-edges bundle (replay)", () => {
  const metaPath = join(EDGES_RECORDING, "meta.json");
  const sessionPath = join(EDGES_RECORDING, "01-ingest", "session.json");
  const findingsPath = join(EDGES_RECORDING, "01-ingest", "output", "findings.json");
  const planPath = join(EDGES_RECORDING, "01-ingest", "output", "remediation-plan.md");

  test("the recording is committed and names its provenance", () => {
    expect(
      existsSync(metaPath),
      "MISSING_PREREQ(triage-rule-edges recording): run bun .claude/skills/test-audit-technical-seo/scripts/capture-page-inventory-ingest.ts --manifest .claude/skills/test-audit-technical-seo/kit/fixtures/triage-rule-edges/manifest.json --dest .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/triage-rule-edges",
    ).toBe(true);
    const meta = readJson(metaPath) as { capture_command?: string; case?: string; source_revision?: string; recorded_at?: string };
    expect(meta.case).toBe("triage-rule-edges");
    expect(meta.capture_command).toContain("triage-rule-edges");
    expect(typeof meta.source_revision).toBe("string");
    expect(typeof meta.recorded_at).toBe("string");
    const session = readJson(sessionPath) as { dispatches: { skill: string }[] };
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe("test-audit-technical-seo");
  });

  test("the sitemap-only orphan indexable URL is one sitemap-membership warning item", () => {
    const plan = readFileSync(planPath, "utf8");
    const blocks = planBlocks(plan);
    // The URL may appear in non-length info items (e.g. the in-range
    // meta-description table); it must be classified as sitemap-membership
    // exactly once and never as an inlinks item.
    const orphan = blocks.filter((b) => b.text.includes("/orphan/"));
    const membership = orphan.filter((b) => b.text.includes("sitemap-membership"));
    expect(membership.length, "the orphan URL has exactly one sitemap-membership plan item").toBe(1);
    expect(
      /warning/i.test(membership[0].section) || /warning/i.test(membership[0].text),
      "the orphan item is warning severity",
    ).toBe(true);
    for (const b of orphan) {
      // The word "inlinks" may appear as evidence ("zero inlinks"); the plan
      // item must not be classified as an `inlinks`-category item.
      expect(
        b.text.split("\n")[0],
        "no plan item classifies the orphan URL under the inlinks category",
      ).not.toMatch(/\(`inlinks`/);
    }
    expect(
      blocks.filter((b) => b.text.includes("unclassified-finding")).length,
      "no unclassified-finding plan items",
    ).toBe(0);

    const findings = readJson(findingsPath) as {
      findings: { category?: string; source_file?: string; evidence?: unknown }[];
    };
    const sitemapFindings = (findings.findings ?? []).filter(
      (f) => f.category === "sitemap-membership" && JSON.stringify(f).includes("/orphan/"),
    );
    expect(sitemapFindings.length, "findings.json carries the sitemap orphan fact").toBe(1);
    // sitemap-membership-mapper: membership facts cite the link export, never sitemaps_all.
    expect(sitemapFindings[0].source_file).toContain("all_inlinks.csv");
    const everyMembership = (findings.findings ?? []).filter((f) => f.category === "sitemap-membership");
    for (const f of everyMembership) {
      expect(f.source_file, "every sitemap-membership finding cites the link export").toBe("all_inlinks.csv");
    }
  });

  test("description lengths classify at the 70 to 160 bounds", () => {
    const plan = readFileSync(planPath, "utf8");
    const blocks = planBlocks(plan);
    const findings = readJson(findingsPath) as {
      findings: { category?: string; evidence?: unknown }[];
    };
    const all = findings.findings ?? [];
    const metaFindingsFor = (slug: string) =>
      all.filter((f) => f.category === "meta-description" && JSON.stringify(f).includes(slug));

    for (const slug of ["desc155", "desc156", "desc160", "desc70"]) {
      // Meta-description length items only: a page-title item quoting "too
      // short" titles is not a description-length classification.
      const hits = blocks.filter(
        (b) => b.text.includes(`/${slug}/`) && b.text.includes("meta-description") && /too long|too short/i.test(b.text),
      );
      expect(hits, `${slug} must not appear in a meta-description too-long or too-short plan item`).toEqual([]);
    }

    for (const [slug, descriptor] of [["desc161", "too long"], ["desc170", "too long"], ["desc69", "too short"]] as const) {
      // One item may bundle several URLs (W2 covers desc161 and desc170), so
      // assert the item(s) carrying the slug classify it, not a 1:1 count.
      // Scoped to meta-description items: other categories can describe a
      // slug with "too short" text without classifying its description.
      const hits = blocks.filter(
        (b) => b.text.includes(`/${slug}/`) && b.text.includes("meta-description") && b.text.toLowerCase().includes(descriptor),
      );
      expect(hits.length, `${slug} appears in a ${descriptor} plan item`).toBeGreaterThanOrEqual(1);
      for (const hit of hits) {
        expect(hit.text).toContain("meta-description");
        expect(hit.text).toContain("review-needed");
        expect(
          /warning/i.test(hit.section) || /warning/i.test(hit.text),
          `${slug} is warning severity`,
        ).toBe(true);
      }
      const facts = metaFindingsFor(slug);
      expect(facts.length, `findings.json carries a meta-description fact for ${slug}`).toBe(1);
      expect(JSON.stringify(facts[0].evidence)).toMatch(new RegExp(`\\b${slug.slice(4)}\\b`));
    }

    for (const slug of ["desc155", "desc156", "desc160", "desc70"]) {
      for (const fact of metaFindingsFor(slug)) {
        expect(
          JSON.stringify(fact.evidence),
          `${slug} ingest emits raw length facts, never a verdict label`,
        ).not.toMatch(/too long|too short/i);
      }
    }
  });
});
