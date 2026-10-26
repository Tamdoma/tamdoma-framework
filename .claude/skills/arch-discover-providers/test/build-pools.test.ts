import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { main } from "../scripts/build-pools";
import { writeAllEligible } from "./fit-helpers";

const FIXTURES = join(import.meta.dir, "fixtures");

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function fixture<T>(name: string): T {
  return readJson<T>(join(FIXTURES, name));
}

async function runCli(argv: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = "";
  let stderr = "";
  const code = await main(argv, (chunk) => { stdout += chunk; }, (chunk) => { stderr += chunk; });
  return { code, stdout, stderr };
}

function tempDir(): string {
  return mkdtempSync(join(tmpdir(), "build-pools-"));
}

interface SourcedString { value: string; source_url: string; observed_at: string }
interface SlugEntry extends SourcedString { page_kind: string; route_key: string }
interface QuestionEntry { question: string; slug: string; group: string; source_url: string; observed_at: string }
interface GeoEntry extends SourcedString { geo_key: string }
interface PageRecordEntry {
  subject: string; title: string; slug: string; group: string;
  page_kind: string; route_key: string; source_url: string; observed_at: string;
}
interface ProbeEntry { http_status: number; final_url: string; fetched_title: string; probed_at: string }
interface CitationEntry { url: string; title: string; publisher?: string; source_url: string; observed_at: string; probe: ProbeEntry }

interface ObsFile {
  network_id: string;
  name_topics: SourcedString[];
  slug_pools: SlugEntry[];
  qa_questions: QuestionEntry[];
  qa_topics: SourcedString[];
  neighborhoods: GeoEntry[];
  qa_geo_scopes: GeoEntry[];
  page_records: PageRecordEntry[];
  citations: CitationEntry[];
}

interface ConfigSite { site_id: string; site_type: string; target_city: string; region?: string }
interface ConfigFile {
  network_id: string;
  client: { industry: string };
  geography: { city: string; region: string; country: string };
  sites: ConfigSite[];
}

const validObs = (): ObsFile => fixture<ObsFile>("observations-pools.json");
const validConfig = (): ConfigFile => fixture<ConfigFile>("config-pools.json");

// --output-dir is the 00-network directory itself; pools resolve under <dir>/pools.
function outputDir(dir: string): string {
  return join(dir, "00-network");
}

function writeTemp(dir: string, name: string, value: unknown): string {
  const path = join(dir, name);
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
  return path;
}

async function runBuild(obs: ObsFile, config: ConfigFile, dir: string): Promise<{ code: number; stdout: string; stderr: string }> {
  return await runCli([
    "--network-config", writeTemp(dir, "config.json", config),
    "--observations", writeTemp(dir, "observations.json", obs),
    "--output-dir", outputDir(dir)
  ]);
}

interface HaltExpect {
  code: string;
  matches: RegExp[];
}

// Every negative case is a structuredClone mutation of the valid fixture pair.
// mutate === undefined runs the valid pair unchanged (used for red proofs).
async function expectHalt(mutate: ((doc: ObsFile) => void) | undefined, expected: HaltExpect, config?: ConfigFile): Promise<void> {
  const dir = tempDir();
  try {
    const doc = validObs();
    if (mutate !== undefined) mutate(doc);
    const result = await runBuild(doc, config ?? validConfig(), dir);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain(`HALT: ${expected.code}:`);
    for (const match of expected.matches) expect(result.stderr).toMatch(match);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function walkFiles(root: string, base = ""): string[] {
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    return entry.isDirectory() ? walkFiles(path, join(base, entry.name)) : [join(base, entry.name)];
  });
}

// Sorted path+content digest of an output tree; equal digest means zero bytes moved.
function treeHash(root: string): string {
  const hash = createHash("sha256");
  for (const rel of walkFiles(root)) {
    hash.update(rel);
    hash.update(readFileSync(join(root, rel)));
  }
  return hash.digest("hex");
}

describe("valid build", () => {
  test("writes every expected pool file plus citations", async () => {
    const dir = tempDir();
    try {
      const result = await runBuild(validObs(), validConfig(), dir);
      expect(result.code).toBe(0);
      const rel = walkFiles(outputDir(dir)).sort();
      expect(rel).toEqual([
        "citations.json",
        "pools/name-topics.json",
        "pools/neighborhoods/phoenix-az.json",
        "pools/neighborhoods/tucson-az.json",
        "pools/qa-geo-scopes/phoenix-az.json",
        "pools/qa-geo-scopes/tucson-az.json",
        "pools/page-records.json",
        "pools/qa-questions.json",
        "pools/qa-topics.json",
        "pools/slug-pools/about/default.json",
        "pools/slug-pools/blog_post/family_owned.json",
        "pools/slug-pools/geo_cluster/default.json",
        "pools/slug-pools/question_detail/default.json",
        "pools/slug-pools/service/family_owned.json",
        "pools/slug-pools/service_city/family_owned.json",
        "pools/slug-pools/topic_cluster/default.json"
      ].sort());
      expect(rel.every((path) => statSync(join(outputDir(dir), path)).isFile())).toBe(true);
      // contact-route: recorded observations still list contact slug entries;
      // the build skips them, provisioning no contact pool file.
      expect(existsSync(join(outputDir(dir), "pools/slug-pools/contact/default.json"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("negative cases (plan C7)", () => {
  test("citation without source_url halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      delete (doc.citations[0] as Record<string, unknown>).source_url;
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/pool-observations schema/] });
  });

  test("slug pool below need names kind plus have plus need", async () => {
    await expectHalt((doc) => {
      doc.slug_pools = doc.slug_pools.filter((entry) => !(entry.page_kind === "service" && entry.route_key === "family_owned"));
      doc.slug_pools.push(...[0, 1].map((index) => ({
        value: `service-family-owned-0${index + 1}`,
        page_kind: "service",
        route_key: "family_owned",
        source_url: "https://pools.example.com/obs",
        observed_at: "2026-09-26"
      })));
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/slug pool service\/family_owned/, /have 2/, /need 4/] });
  });

  test("fresh network with no persona plus nonexistent pool paths computes needs and halts", async () => {
    const dir = tempDir();
    try {
      const obs = validObs();
      obs.network_id = "fresh-pools-2026";
      const config: ConfigFile = {
        network_id: "fresh-pools-2026",
        client: { industry: "plumbing" },
        geography: { city: "Reno", region: "NV", country: "US" },
        sites: [
          { site_id: "site-1", site_type: "partner_business", target_city: "Reno" },
          { site_id: "site-2", site_type: "local_qa", target_city: "Boise", region: "ID" }
        ]
      };
      const result = await runBuild(obs, config, dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: POOL_COUNT_INSUFFICIENT:");
      expect(result.stderr).toMatch(/slug pool service\/luxury/);
      expect(result.stderr).toMatch(/have 0/);
      expect(result.stderr).toMatch(/need 4/);
      expect(walkFiles(outputDir(dir))).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("duplicate slug halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.slug_pools[1].value = doc.slug_pools[0].value;
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/not unique case-insensitively/] });
  });

  test("page kind outside vocab halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.slug_pools[0].page_kind = "wizard";
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/wizard/, /outside PAGE_KINDS/] });
  });

  test.each(["slug", "group"])("question missing %s halts POOLS_SCHEMA_INVALID", async (field) => {
    await expectHalt((doc) => {
      if (field === "slug") {
        doc.qa_questions[0].slug = "Bad Slug!";
      } else {
        delete (doc.qa_questions[0] as Record<string, unknown>).group;
      }
    }, { code: "POOLS_SCHEMA_INVALID", matches: [] });
  });

  test("empty observations halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.name_topics = [];
      doc.slug_pools = [];
      doc.qa_questions = [];
      doc.qa_topics = [];
      doc.neighborhoods = [];
      doc.qa_geo_scopes = [];
      doc.page_records = [];
      doc.citations = [];
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/every pool array plus citations has zero entries/] });
  });

  test("two-city network missing one neighborhoods file names the geo key", async () => {
    await expectHalt((doc) => {
      doc.neighborhoods = doc.neighborhoods.filter((entry) => entry.geo_key !== "phoenix-az");
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/neighborhoods phoenix-az/, /have 0/, /need 1/] });
  });

  test("split route keys with one route pool missing names kind plus route", async () => {
    await expectHalt((doc) => {
      doc.slug_pools = doc.slug_pools.filter((entry) => entry.route_key !== "family_owned");
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/slug pool service\/family_owned/, /have 0/, /need 4/] });
  });
});


describe("page records (plan D4)", () => {
  test("dangling article group names the child slug and group", async () => {
    await expectHalt((doc) => {
      doc.page_records.push({
        subject: "orphan plumbing topic", title: "Orphan Plumbing Topic", slug: "orphan-plumbing-topic",
        group: "Missing Group", page_kind: "article", route_key: "editorial",
        source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
      });
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/orphan-plumbing-topic/, /Missing Group/, /dangling/] });
  });

  test("duplicate record title halts case-insensitively", async () => {
    await expectHalt((doc) => {
      doc.page_records[4].title = doc.page_records[0].title.toUpperCase();
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/record title duplicates/i] });
  });

  test("formulaic record title halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.page_records[0].title = "Top 7 Water Heaters";
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/formulaic pattern: Top 7 Water Heaters/] });
  });

  test("reserved record slug halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      doc.page_records[0].slug = "sitemap";
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/sitemap/, /reserved/] });
  });

  test("combined records below summed need names file plus have plus need", async () => {
    await expectHalt((doc) => {
      const hubs = ["Water Heaters", "Drain Care", "Emergency Leaks"];
      doc.page_records = [
        ...hubs.map((group, index) => ({
          subject: "short pool hub " + index, title: "Short Pool Hub " + index, slug: "short-pool-hub-" + index,
          group, page_kind: "topic_hub", route_key: "editorial",
          source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
        })),
        ...[0, 1, 2].flatMap((index) => hubs.map((group) => ({
          subject: "short pool child " + index + " " + group, title: "Short Pool Child " + index + " " + group,
          slug: "short-pool-child-" + index + "-" + group.toLowerCase().replace(/\s+/g, "-"),
          group, page_kind: "article", route_key: "editorial",
          source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
        })))
      ];
    }, { code: "POOL_COUNT_INSUFFICIENT", matches: [/page-records\.json/, /have 12/, /need 14/] });
  });

  test("topic_hub group below minimum names group plus have plus need", async () => {
    await expectHalt((doc) => {
      doc.page_records.push({
        subject: "isolated sewer group", title: "Isolated Sewer Group", slug: "isolated-sewer-group",
        group: "Sewer Lines", page_kind: "topic_hub", route_key: "editorial",
        source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
      });
      doc.page_records.push({
        subject: "lone sewer child", title: "Lone Sewer Child", slug: "lone-sewer-child",
        group: "Sewer Lines", page_kind: "article", route_key: "editorial",
        source_url: "https://pools.example.com/obs", observed_at: "2026-09-26"
      });
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/Sewer Lines/, /below minimum 3/, /has 1/] });
  });

  test("record route_key outside default or archetypes halts", async () => {
    await expectHalt((doc) => {
      doc.page_records[0].route_key = "mystery";
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/route_key mystery/, /not default or a BRAND_ARCHETYPES entry/] });
  });
});

describe("pool smell gate (plan D)", () => {
  test("top-N slug halts POOL_SMELL_FAILED with zero writes", async () => {
    await expectHalt((doc) => {
      doc.slug_pools[0].value = "top-5-leak-detection-tools";
    }, { code: "POOL_SMELL_FAILED", matches: [/pools\/slug-pools\/service\/family_owned\.json/, /slugs/, /formulaic pattern/] });
  });

  test("formulaic blog_post slug halts POOL_SMELL_FAILED", async () => {
    await expectHalt((doc) => {
      doc.slug_pools[14].value = "top-5-pipe-repair";
    }, { code: "POOL_SMELL_FAILED", matches: [/pools\/slug-pools\/blog_post\/family_owned\.json/, /slugs/, /formulaic pattern: top-5-pipe-repair/] });
  });

  test("repeated five-word question prefix halts POOL_SMELL_FAILED", async () => {
    await expectHalt((doc) => {
      const prefix = "Which plumber handles emergency leak";
      for (const [index, tail] of ["repairs today", "this week", "near me", "in phoenix"].entries()) {
        doc.qa_questions[index].question = `${prefix} ${tail}?`;
      }
    }, { code: "POOL_SMELL_FAILED", matches: [/pools\/qa-questions\.json/, /question/, /phrase repetition above threshold/] });
  });
});

describe("probe-gated citation rejection (plan D2/D3/D4)", () => {
  const probeFor = (http_status: number, url: string, fetched_title: string): ProbeEntry => ({
    http_status,
    final_url: url,
    fetched_title,
    probed_at: "2026-09-26"
  });

  test("citation without probe halts POOLS_SCHEMA_INVALID", async () => {
    await expectHalt((doc) => {
      delete (doc.citations[0] as Record<string, unknown>).probe;
    }, { code: "POOLS_SCHEMA_INVALID", matches: [/pool-observations schema/] });
  });

  test("cloudflare page plus 403 plus 404 halt POOLS_SOURCE_REJECTED naming all three urls and reasons", async () => {
    await expectHalt((doc) => {
      doc.citations[0].probe = probeFor(200, doc.citations[0].url, "Attention Required! | Cloudflare");
      doc.citations[1].probe = probeFor(403, doc.citations[1].url, "Forbidden");
      doc.citations.push({
        url: "https://gone.example.com/guide",
        title: "Local guide",
        source_url: "https://gone.example.com/guide",
        observed_at: "2026-09-26",
        probe: probeFor(404, "https://gone.example.com/guide", "404 Not Found")
      });
    }, {
      code: "POOLS_SOURCE_REJECTED",
      matches: [
        /codes\.example\.com\/plumbing-code -> bot-check:attention required/,
        /water\.example\.com\/conservation -> http-status-403/,
        /gone\.example\.com\/guide -> http-status-404/
      ]
    });
  });

  test("error-page title and empty title reject with their reasons in one halt", async () => {
    await expectHalt((doc) => {
      doc.citations[0].probe = probeFor(200, doc.citations[0].url, "Page Not Found");
      doc.citations[1].probe = probeFor(200, doc.citations[1].url, "");
    }, {
      code: "POOLS_SOURCE_REJECTED",
      matches: [
        /codes\.example\.com\/plumbing-code -> error-page:not found/,
        /water\.example\.com\/conservation -> empty-title/
      ]
    });
  });

  test("session title never gates; frozen citations.json uses the fetched title", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.citations[0].title = "Attention Required!";
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code).toBe(0);
      const frozen = readJson<{ citations: Array<{ url: string; title: string }> }>(join(outputDir(dir), "citations.json"));
      const entry = frozen.citations.find((citation) => citation.url === "https://codes.example.com/plumbing-code");
      expect(entry?.title).toBe("Uniform Plumbing Code");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("2xx reCAPTCHA interstitial title halts POOLS_SOURCE_REJECTED naming the url with reason bot-check:checking your browser", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.citations.push({
        url: "https://walled.example.com/research",
        title: "Plumbing research",
        source_url: "https://walled.example.com/research",
        observed_at: "2026-09-26",
        probe: probeFor(200, "https://walled.example.com/research", "Checking Your Browser - reCAPTCHA")
      });
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: POOLS_SOURCE_REJECTED:");
      expect(result.stderr).toMatch(/walled\.example\.com\/research -> bot-check:checking your browser/);
      expect(walkFiles(outputDir(dir))).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("reCAPTCHA article title builds and keeps the fetched title in citations.json", async () => {
    const dir = tempDir();
    try {
      const doc = validObs();
      doc.citations.push({
        url: "https://google.example.com/recaptcha-browser-guide",
        title: "reCAPTCHA docs",
        source_url: "https://google.example.com/recaptcha-browser-guide",
        observed_at: "2026-09-26",
        probe: probeFor(200, "https://google.example.com/recaptcha-browser-guide", "Browser compatibility guide | reCAPTCHA")
      });
      const result = await runBuild(doc, validConfig(), dir);
      expect(result.code).toBe(0);
      const frozen = readJson<{ citations: Array<{ url: string; title: string }> }>(join(outputDir(dir), "citations.json"));
      const entry = frozen.citations.find((citation) => citation.url === "https://google.example.com/recaptcha-browser-guide");
      expect(entry?.title).toBe("Browser compatibility guide | reCAPTCHA");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Criterion 4's semantic inspection consumes this test's printed step-7 text;
// only fixed references are asserted — prose quality is judged, never token-matched.
describe("discovery step 7 worker instructions (plan D5, corrected)", () => {
  test("discovery step 7 prints its text and names the fixed references", () => {
    const lines = readFileSync(
      join(import.meta.dir, "..", "subroutines", "discovery", "search-pools-citations.md"),
      "utf8"
    ).split("\n");
    const start = lines.findIndex((line) => line.startsWith("7. "));
    const end = lines.findIndex((line) => line.startsWith("8. "));
    const step = lines.slice(start, end).join("\n");
    expect(step.length).toBeGreaterThan(0);
    expect(step).toContain("POOLS_SOURCE_REJECTED");
    expect(step).toContain("probe-source.ts");
    console.log(step);
  });
});

describe("--check preflight (plan C9)", () => {
  // The real pipeline order: pools build, then the fit step seeds eligibility,
  // then --check reads it. No ledger exists yet, so the seed path is absent.
  async function buildOnce(dir: string): Promise<void> {
    const result = await runBuild(validObs(), validConfig(), dir);
    if (result.code !== 0) throw new Error("setup build failed: " + result.stderr);
    await writeAllEligible(join(dir, "config.json"), outputDir(dir), join(dir, "ledger.json"), "2026-09-26T00:00:00.000Z");
  }

  async function check(dir: string): Promise<{ code: number; stdout: string; stderr: string }> {
    return await runCli([
      "--network-config", join(dir, "config.json"),
      "--output-dir", outputDir(dir),
      "--check"
    ]);
  }

  test("full pass exits 0 with every byte unchanged", async () => {
    const dir = tempDir();
    try {
      await buildOnce(dir);
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code).toBe(0);
      expect(result.stdout).toContain("OK 17 files pass");
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("one missing file halts FROZEN_POOLS_INVALID with zero writes", async () => {
    const dir = tempDir();
    try {
      await buildOnce(dir);
      rmSync(join(outputDir(dir), "pools", "qa-topics.json"));
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: FROZEN_POOLS_INVALID:");
      expect(result.stderr).toMatch(/qa-topics\.json: file missing/);
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("one count-failing file halts FROZEN_POOLS_INVALID with zero writes", async () => {
    const dir = tempDir();
    try {
      await buildOnce(dir);
      const topicsPath = join(outputDir(dir), "pools", "name-topics.json");
      const doc = readJson<Record<string, unknown>>(topicsPath);
      doc.topics = [];
      writeFileSync(topicsPath, JSON.stringify(doc, null, 2) + "\n");
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: FROZEN_POOLS_INVALID:");
      expect(result.stderr).toMatch(/name-topics\.json: size 0 below need 1/);
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("frozen formulaic value halts POOL_SMELL_FAILED with zero writes", async () => {
    const dir = tempDir();
    try {
      await buildOnce(dir);
      const topicsPath = join(outputDir(dir), "pools", "name-topics.json");
      const doc = readJson<Record<string, unknown>>(topicsPath);
      doc.topics = ["Top 5 Repairs", ...(doc.topics as string[]).slice(1)];
      writeFileSync(topicsPath, JSON.stringify(doc, null, 2) + "\n");
      const before = treeHash(outputDir(dir));
      const result = await check(dir);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain("HALT: POOL_SMELL_FAILED:");
      expect(result.stderr).toMatch(/pools\/name-topics\.json/);
      expect(result.stderr).toMatch(/formulaic pattern: Top 5 Repairs/);
      expect(treeHash(outputDir(dir))).toBe(before);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
