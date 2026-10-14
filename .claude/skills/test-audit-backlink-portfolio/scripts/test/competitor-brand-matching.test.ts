import { afterEach, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// competitor-brand-names leaf, criterion 2/5 proof at the real boundary: the
// production rebuild entry classifies competitor anchors against brand names
// imported into the manifest from the site vocabulary's competitor_brands
// section. Brand strings are hand-written (standing design: they never reach
// the scrubbed pull-slice fixture). Domain-label-only detection is deleted,
// so a competitor with no competitor_brands entry never produces branded rows.

const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const entryScript = join(skillRoot, "scripts", "rebuild-analysis-inputs.ts");

const tempRoots: string[] = [];
afterEach(() => {
  while (tempRoots.length > 0) rmSync(tempRoots.pop()!, { recursive: true, force: true });
});

const SITE = "brand-case.test";
const RUN = "2026-10-15T00-00-00Z";

interface EntryResult {
  status: number;
  stdout: string;
  stderr: string;
}

const runEntry = (manifestPath: string): EntryResult => {
  const result = Bun.spawnSync(["bun", entryScript, "--manifest", manifestPath], {
    stdout: "pipe",
    stderr: "pipe",
  });
  return { status: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
};

const csv = (header: string, rows: string[][]): string =>
  `${[header, ...rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replaceAll('"', '""')}"` : c)).join(","))].join("\n")}\n`;

const ANCHORS_HEADER = "anchor,links_to_target,refdomains,refpages,dofollow_links,top_domain_rating,first_seen,last_seen,is_spam";
const REFDOMAINS_HEADER = "domain,domain_rating,links_to_target,first_seen,last_seen,traffic_domain,is_spam";
const BACKLINKS_HEADER = "url_from,url_to,anchor,link_type,domain_rating_source,url_rating_source,first_seen_link,last_visited,is_dofollow,is_spam,traffic,link_status";

const anchorRow = (anchor: string, refdomains = 1, isSpam = "false"): string[] =>
  [anchor, "1", String(refdomains), "1", "1", "40", "2024-01-01T00:00:00Z", "2024-06-01T00:00:00Z", isSpam];

const COMPETITORS: Array<{ slug: string; host: string }> = [
  { slug: "air-experts", host: "airexpertsnj.com" },
  { slug: "michael-and-son", host: "mikeson.com" },
  { slug: "comfort-monster", host: "comfortmonsterair.com" },
  { slug: "all-american", host: "allamericanair.com" },
  { slug: "loving-air", host: "lovingairinc.com" },
  { slug: "precision", host: "precisionheatingoil.com" },
];

// Brand names an extraction agent derives: none is recoverable from the
// registrable label alone, which is the entire defect this leaf fixes.
const COMPETITOR_BRANDS: Record<string, { brands: string[]; source: string }> = {
  "airexpertsnj.com": { brands: ["Air Experts"], source: "competitor anchors: 'Air Experts' repeated" },
  "mikeson.com": { brands: ["Michael & Son"], source: "competitor anchors" },
  "comfortmonsterair.com": { brands: ["Comfort Monster"], source: "competitor anchors" },
  "allamericanair.com": { brands: ["All American"], source: "competitor anchors" },
  "lovingairinc.com": { brands: ["Loving Air"], source: "competitor anchors" },
  "precisionheatingoil.com": { brands: ["Precision Heating Oil"], source: "competitor anchors" },
};

const writeCompetitorCsvs = (dir: string, anchors: string[][]): void => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "anchors.csv"), csv(ANCHORS_HEADER, anchors));
  writeFileSync(
    join(dir, "referring-domains.csv"),
    csv(REFDOMAINS_HEADER, [["example-ref.com", "40", "1", "2024-01-01T00:00:00Z", "2024-06-01T00:00:00Z", "", "false"]]),
  );
  writeFileSync(
    join(dir, "backlinks.csv"),
    csv(BACKLINKS_HEADER, [[
      "https://example-ref.com/post", "https://target.test/", anchors[0]?.[0] ?? "x", "text",
      "40", "20", "2024-01-01T00:00:00Z", "2024-06-01T00:00:00Z", "true", "false", "100", "live",
    ]]),
  );
};

interface CaseSpec {
  host: string;
  anchors: string[][];
  brands: Record<string, { brands: string[]; source: string }> | null;
}

/** Seed a run folder: one neutral target pull plus one competitor pull. */
const makeWorkspace = (spec: CaseSpec): { runRoot: string; manifestPath: string; slug: string } => {
  const root = mkdtempSync(join(tmpdir(), "competitor-brand-matching-"));
  tempRoots.push(root);
  const runRoot = join(root, "seo", SITE, "backlink-pulls", RUN);
  const slug = `comp-${spec.host.replaceAll(".", "-")}`;
  mkdirSync(runRoot, { recursive: true });
  writeCompetitorCsvs(join(runRoot, "raw"), [
    anchorRow("brand-case.test", 3),
    anchorRow("https://brand-case.test/services", 2),
  ]);
  writeCompetitorCsvs(join(runRoot, "raw", "competitors", slug), spec.anchors);
  const manifest = {
    run_id: RUN,
    site_slug: SITE,
    target_url: `https://${SITE}/`,
    pulled_at: "2026-10-15T00:00:00Z",
    input_source: "ahrefs-api",
    quota_cost: null,
    competitors: [{ competitor_slug: slug, host: spec.host, registrable_domain: spec.host, source_clusters: [] }],
    target_site_tokens: {
      domain_tokens: ["brand-case.test", "www.brand-case.test"],
      brand_tokens: ["Brand Case"],
      service_tokens: ["hvac", "heating repair"],
      location_tokens: [],
      competitor_domain_tokens: [],
      body_scrape_sentinels: ["sentinel"],
      cluster_taxonomy: {},
    },
    unknown_headers: { anchors: [], referring_domains: [], backlinks: [] },
    ...(spec.brands === null ? {} : { competitor_brands: spec.brands }),
  };
  const manifestPath = join(runRoot, "manifest.json");
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  return { runRoot, manifestPath, slug };
};

interface ClassifiedRow {
  anchor: string;
  bucket: string;
  free_text_residual: string;
}

interface RebuildResult {
  competitors: Record<string, { classified_anchors: ClassifiedRow[] }>;
}

const classified = (result: EntryResult, slug: string): ClassifiedRow[] => {
  expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
  const rebuilt = JSON.parse(result.stdout) as RebuildResult;
  return rebuilt.competitors[slug].classified_anchors;
};

const bucketOf = (rows: ClassifiedRow[], anchor: string): string =>
  rows.find((row) => row.anchor === anchor)!.bucket;

describe("competitor brand matching", () => {
  test.each([
    { host: "airexpertsnj.com", brand: "Air Experts", anchor: "Air Experts" },
    { host: "mikeson.com", brand: "Michael & Son", anchor: "Michael & Son" },
    { host: "mikeson.com", brand: "Michael & Son", anchor: "Michael and Son Heating" },
    { host: "comfortmonsterair.com", brand: "Comfort Monster", anchor: "Comfort Monster Heating & Air" },
    { host: "allamericanair.com", brand: "All American", anchor: "All American" },
    { host: "precisionheatingoil.com", brand: "Precision Heating Oil", anchor: "Precision Heating Oil" },
  ])("$anchor on $host counts as branded", ({ host, anchor }) => {
    const { manifestPath, slug } = makeWorkspace({ host, anchors: [anchorRow(anchor)], brands: COMPETITOR_BRANDS });
    expect(bucketOf(classified(runEntry(manifestPath), slug), anchor)).toBe("branded");
  });

  test("branded counting needs the real name, not the domain label", () => {
    const { manifestPath, slug } = makeWorkspace({
      host: "lovingairinc.com",
      anchors: [
        anchorRow("Loving Air replaced our furnace"),
        anchorRow("lovingairinc.com"),
        anchorRow("Back when I launched lovingairinc.com"),
      ],
      brands: COMPETITOR_BRANDS,
    });
    const rows = classified(runEntry(manifestPath), slug);
    // The real name "Loving Air" is branded even though the label is lovingairinc.
    expect(bucketOf(rows, "Loving Air replaced our furnace")).toBe("branded");
    // A bare domain mention is not a brand mention (naked-url or fallthrough,
    // never branded).
    expect(bucketOf(rows, "lovingairinc.com")).not.toBe("branded");
    // Spam testimonial: only the web address is named — the domain strip runs
    // first, leaving a residual with no brand evidence.
    expect(bucketOf(rows, "Back when I launched lovingairinc.com")).not.toBe("branded");
  });

  test("PBN ad and truncated URL anchors are not branded", () => {
    const { manifestPath, slug } = makeWorkspace({
      host: "airexpertsnj.com",
      anchors: [
        anchorRow("boost rankings fast at airexpertsnj.com with dofollow links", 1, "true"),
        anchorRow("airexpertsnj.com/services/heat-pump"),
      ],
      brands: COMPETITOR_BRANDS,
    });
    const rows = classified(runEntry(manifestPath), slug);
    for (const row of rows) expect(row.bucket).not.toBe("branded");
  });

  test("a competitor with no competitor_brands entry never classifies branded", () => {
    const { manifestPath, slug } = makeWorkspace({
      host: "lovingairinc.com",
      anchors: [anchorRow("lovingairinc"), anchorRow("Loving Air")],
      brands: {},
    });
    const rows = classified(runEntry(manifestPath), slug);
    // Deletion of the domain-label fallback: even an exact label match and a
    // real-name string produce no branded bucket without declared brands.
    for (const row of rows) expect(row.bucket).not.toBe("branded");
  });
});
