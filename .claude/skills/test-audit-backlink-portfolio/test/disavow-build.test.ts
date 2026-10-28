/**
 * disavow-build boundary tests (leaf disavow-evidence-scope, plan D1/D13).
 *
 * Exercises the production builder `scripts/build-disavow.ts` as a spawned
 * process over synthesized run folders in tmpdirs: manifest + raw CSVs +
 * analysis stage outputs, then asserts on the files it writes. Negative
 * inputs are hand-written (standing design allows this); the builder binary
 * is always the real one.
 *
 * Criteria covered: 1 (Robert-shaped mass-spam render + labels), 2 (each
 * failing trigger predicate renders no line), 3 (legit-content marks),
 * 4 (exact source host, no root collapse), 5 (protected_domains + prior
 * lines), 6 (surge alone not justified), 7 (TLD review comments only),
 * 8 (flagged_hosts in toxicity summary), 9 (upload_advice value),
 * 10 (rule data in rules-adopted.yaml drives output).
 */
import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const BUILDER = join(repoRoot, ".claude", "skills", "test-audit-backlink-portfolio", "scripts", "build-disavow.ts");
const RULES = join(repoRoot, ".claude", "skills", "test-audit-backlink-portfolio", "kit", "disavow-rules", "rules-adopted.yaml");

const SITE = "fixture-target.test";
const RUN_ID = "2026-10-20T00-00-00Z";

interface Spawned {
  status: number;
  stdout: string;
  stderr: string;
}

const runBuilder = (manifestPath: string, extra: string[] = []): Spawned => {
  const result = Bun.spawnSync(["bun", BUILDER, "--manifest", manifestPath, ...extra], {
    stdout: "pipe",
    stderr: "pipe",
  });
  return { status: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
};

// --- run folder synthesis -------------------------------------------------

const TOKENS = {
  domain_tokens: [SITE, `www.${SITE}`],
  brand_tokens: ["Fixture Target"],
  location_tokens: ["Metropolis"],
  service_tokens: ["furnace repair", "hvac service"],
  competitor_domain_tokens: [],
  body_scrape_sentinels: ["fixture sentinel phrase"],
  cluster_taxonomy: {},
};

const BACKLINK_HEADER =
  "url_from,url_to,anchor,link_type,domain_rating_source,url_rating_source,first_seen_link,last_visited,is_dofollow";

interface LinkSeed {
  host: string;
  anchor: string;
  target?: string;
  linkType?: string;
  firstSeen?: string;
}

const backlinkRow = (seed: LinkSeed): string =>
  [
    `https://${seed.host}/post`,
    seed.target ?? `https://${SITE}/`,
    seed.anchor,
    seed.linkType ?? "text",
    "30",
    "5",
    seed.firstSeen ?? "2026-10-01T00:00:00Z",
    "2026-10-10T00:00:00Z",
    "true",
  ].join(",");

const writeRun = (
  links: LinkSeed[],
  opts: {
    referringDomains?: string[];
    grades?: Record<string, string>; // host -> ahrefs grade
    marks?: unknown; // written to analysis/disavow-legit-marks.json
    topicality?: unknown[]; // written to analysis/source-topicality-findings.json
    justification?: Record<string, unknown>;
    protectedDomains?: unknown[];
    prior?: string[]; // lines for a prior disavow file
    priorPlace?: { status: string; source: string; date: string; lines?: string[] }; // seeds seo/<site>/disavow/
    decoyRunLines?: string[]; // sibling run folder disavow.txt the builder must ignore
  } = {},
): { runRoot: string; manifestPath: string; priorPath: string } => {
  const root = mkdtempSync(join(tmpdir(), "disavow-build-"));
  const runRoot = join(root, "seo", SITE, "backlink-pulls", RUN_ID);
  mkdirSync(join(runRoot, "raw"), { recursive: true });
  mkdirSync(join(runRoot, "analysis"), { recursive: true });

  const manifest: Record<string, unknown> = {
    run_id: RUN_ID,
    site_slug: SITE,
    target_url: `https://${SITE}/`,
    pulled_at: "2026-10-20T00:00:00Z",
    input_source: "user-csv",
    toxicity_window_days: 90,
    disavow_justification: opts.justification ?? {
      status: "justified",
      evidence: "manual-action",
      notes: "",
      recorded_at: "2026-10-20T00:00:00Z",
    },
    target_site_tokens: TOKENS,
  };
  if (opts.protectedDomains !== undefined) manifest.protected_domains = opts.protectedDomains;
  writeFileSync(join(runRoot, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  writeFileSync(join(runRoot, "raw", "anchors.csv"), "anchor,links_to_target,refdomains,refpages\n", "utf8");
  const refdomains = opts.referringDomains ?? links.map((l) => l.host);
  writeFileSync(
    join(runRoot, "raw", "referring-domains.csv"),
    `domain,domain_rating,links_to_target,first_seen,last_seen\n${refdomains
      .map((d) => `${d},30,1,2026-10-01T00:00:00Z,2026-10-10T00:00:00Z`)
      .join("\n")}\n`,
    "utf8",
  );
  writeFileSync(
    join(runRoot, "raw", "backlinks.csv"),
    `${BACKLINK_HEADER}\n${links.map(backlinkRow).join("\n")}\n`,
    "utf8",
  );

  const grades = opts.grades ?? {};
  writeFileSync(
    join(runRoot, "analysis", "link-grades.json"),
    `${JSON.stringify(
      {
        findings: Object.entries(grades).map(([host, grade], i) => ({
          detector_id: "ahrefs-spam-signals",
          link_id: `link-${i}`,
          grade,
          scope: "target",
          rule_hits: [
            {
              rule_id: `${grade}-fixture-rule`,
              citation_chain: ["ahrefs-is-spam-field"],
              matched_signals: { is_spam: true },
            },
          ],
          link_summary: {
            source_url: `https://${host}/post`,
            target_url: `https://${SITE}/`,
            anchor_text: links.find((l) => l.host === host)?.anchor ?? "",
            link_type: "dofollow",
          },
        })),
        summaries: [],
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  writeFileSync(
    join(runRoot, "analysis", "source-topicality-findings.json"),
    `${JSON.stringify(opts.topicality ?? [], null, 2)}\n`,
    "utf8",
  );
  if (opts.marks !== undefined) {
    writeFileSync(
      join(runRoot, "analysis", "disavow-legit-marks.json"),
      `${JSON.stringify(opts.marks)}\n`,
      "utf8",
    );
  }

  const priorPath = join(root, "prior-disavow.txt");
  if (opts.prior !== undefined) writeFileSync(priorPath, `${opts.prior.join("\n")}\n`, "utf8");

  // prior-disavow-lookup: the fixed per-site place seo/<site>/disavow/ is a
  // sibling of backlink-pulls/; the builder derives and reads it itself.
  if (opts.priorPlace !== undefined) {
    const place = join(root, "seo", SITE, "disavow");
    mkdirSync(place, { recursive: true });
    writeFileSync(
      join(place, "prior.yaml"),
      `status: ${opts.priorPlace.status}\nsource: ${JSON.stringify(opts.priorPlace.source)}\ndate: ${opts.priorPlace.date}\n`,
      "utf8",
    );
    if (opts.priorPlace.lines !== undefined)
      writeFileSync(join(place, "prior.txt"), `${opts.priorPlace.lines.join("\n")}\n`, "utf8");
  }
  if (opts.decoyRunLines !== undefined) {
    const decoy = join(root, "seo", SITE, "backlink-pulls", "2027-01-01T00-00-00Z");
    mkdirSync(decoy, { recursive: true });
    writeFileSync(join(decoy, "disavow.txt"), `${opts.decoyRunLines.join("\n")}\n`, "utf8");
  }
  return { runRoot, manifestPath: join(runRoot, "manifest.json"), priorPath };
};

const read = (runRoot: string, rel: string): string => readFileSync(join(runRoot, rel), "utf8");
const readJson = (runRoot: string, rel: string): Record<string, unknown> =>
  JSON.parse(read(runRoot, rel)) as Record<string, unknown>;

/** Non-comment disavow upload lines. */
const uploadLines = (text: string): string[] =>
  text.split("\n").filter((l) => l.trim() !== "" && !l.startsWith("#"));

test("F1: source URLs retain www and subdomains despite broader declared domains", () => {
  const hosts: string[] = ["www.spam-vendor.test", "bad.pages.dev"];
  const run: ReturnType<typeof writeRun> = writeRun(
    hosts.map((host) => ({ host, anchor: "casino backlinks telegram" })),
    { grades: Object.fromEntries(hosts.map((host) => [host, "high"])) },
  );
  try {
    const rows: string[] = read(run.runRoot, "raw/backlinks.csv").trimEnd().split("\n");
    writeFileSync(join(run.runRoot, "raw/backlinks.csv"),
      `${rows.map((row, index) => `${row},${index === 0 ? "url_from_domain" : index === 1 ? "spam-vendor.test" : "pages.dev"}`).join("\n")}\n`);
    const result: Spawned = runBuilder(run.manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    expect(uploadLines(read(run.runRoot, "disavow.txt")).sort()).toEqual(hosts.map((host) => `domain:${host}`).sort());
    const manifest: Record<string, unknown> = readJson(run.runRoot, "manifest.json");
    expect((manifest.toxicity_summary as { flagged_hosts: string[] }).flagged_hosts).toEqual([...hosts].sort());
  } finally {
    rmSync(run.runRoot, { recursive: true });
  }
});

// The Robert-shaped anchor: one long promotional blurb, 393-char class.
const ROBERT_ANCHOR =
  "Best price guaranteed on industrial coating supplies and bulk orders today " +
  "visit our online shop for discounts free shipping and expert support for " +
  "contractors and property managers every day of the week nationwide now";
const ROBERT_HOSTS = Array.from({ length: 12 }, (_, i) => `spam-shop-${i}.shop`);

const robertRun = (
  opts: Parameters<typeof writeRun>[1] = {},
  hosts: string[] = ROBERT_HOSTS,
): ReturnType<typeof writeRun> =>
  writeRun(
    hosts.map((host) => ({ host, anchor: ROBERT_ANCHOR })),
    {
      grades: Object.fromEntries(hosts.map((h) => [h, "high"])),
      ...opts,
    },
  );

describe("build-disavow anchor-content rule (criterion 1)", () => {
  test("200+ char anchor on 10+ hosts with Ahrefs high renders labelled lines", () => {
    const { runRoot, manifestPath } = robertRun();
    const result = runBuilder(manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");

    const lines = uploadLines(read(runRoot, "disavow.txt"));
    expect(lines.sort()).toEqual(ROBERT_HOSTS.map((h) => `domain:${h}`).sort());
    const raw = read(runRoot, "disavow.txt");
    for (const host of ROBERT_HOSTS) {
      expect(raw).toContain(`domain:${host}`);
      expect(raw).toContain("automated mass spam");
    }

    const toxRows = read(runRoot, "raw/toxic-links.csv");
    expect(toxRows.split("\n").filter((l) => l.startsWith("Tier 3")).length).toBe(12);
    expect(toxRows).toContain("anchor-mass-spam");

    const manifest = readJson(runRoot, "manifest.json");
    const summary = manifest.toxicity_summary as { flagged_hosts: string[]; by_tier: Record<string, number> };
    expect(summary.flagged_hosts).toEqual([...ROBERT_HOSTS].sort());
    expect(summary.by_tier["Tier 3"]).toBe(12);
    const disavow = manifest.disavow_summary as {
      per_domain_count: number;
      upload_advice: string;
      rendered_candidates: Array<{ entry: string; reason_label: string }>;
    };
    expect(disavow.per_domain_count).toBe(12);
    expect(disavow.upload_advice).toBe("recommended");
    expect(disavow.rendered_candidates.length).toBe(12);
    expect(disavow.rendered_candidates.every((c) => c.reason_label.length > 0)).toBe(true);
  });
});

describe("build-disavow negative matrix (criterion 2)", () => {
  test("each case failing exactly one trigger predicate renders no uploadable line", () => {
    const cases: Array<{ name: string; links: LinkSeed[]; grades: Record<string, string> }> = [
      {
        name: "ahrefs-below-high: syndicated/directory/widget anchors with medium grade",
        links: [
          { host: "release-wire.test", anchor: ROBERT_ANCHOR },
          { host: "dir-listing.test", anchor: ROBERT_ANCHOR },
          { host: "widget-badge.test", anchor: ROBERT_ANCHOR },
          ...ROBERT_HOSTS.slice(0, 9).map((host) => ({ host, anchor: ROBERT_ANCHOR })),
        ],
        grades: Object.fromEntries(
          [...ROBERT_HOSTS.slice(0, 9), "release-wire.test", "dir-listing.test", "widget-badge.test"].map(
            (h) => [h, "medium"],
          ),
        ),
      },
      {
        name: "fewer than 10 distinct hosts",
        links: ROBERT_HOSTS.slice(0, 9).map((host) => ({ host, anchor: ROBERT_ANCHOR })),
        grades: Object.fromEntries(ROBERT_HOSTS.slice(0, 9).map((h) => [h, "high"])),
      },
      {
        name: "url-only anchor",
        links: ROBERT_HOSTS.map((host) => ({ host, anchor: `https://${SITE}/promo-page` })),
        grades: Object.fromEntries(ROBERT_HOSTS.map((h) => [h, "high"])),
      },
      {
        name: "vendor flag on content the anchor rule does not fire on",
        links: ROBERT_HOSTS.map((host) => ({ host, anchor: "useful industry guide" })),
        grades: Object.fromEntries(ROBERT_HOSTS.map((h) => [h, "high"])),
      },
    ];
    for (const c of cases) {
      const { runRoot, manifestPath } = writeRun(c.links, { grades: c.grades });
      const result = runBuilder(manifestPath);
      expect({ name: c.name, out: `${result.status}: ${result.stderr.trim()}` }).toEqual({
        name: c.name,
        out: "0: ",
      });
      expect({ name: c.name, lines: uploadLines(read(runRoot, "disavow.txt")) }).toEqual({
        name: c.name,
        lines: [],
      });
      rmSync(runRoot, { recursive: true, force: true });
    }
  });
});

describe("build-disavow legit-content marks (criterion 3)", () => {
  test("marked qualifying host renders only as review comment; unmarked renders labelled line", () => {
    const marked = ROBERT_HOSTS[0];
    const { runRoot, manifestPath } = robertRun({
      marks: {
        marks: [
          { host: marked, content_class: "press release", reason: "syndicated release copy, editorially placed" },
          { host: "not-a-candidate.test", content_class: "widget", reason: "host does not meet predicates" },
        ],
      },
    });
    const result = runBuilder(manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const raw = read(runRoot, "disavow.txt");
    expect(raw).not.toContain(`\ndomain:${marked}`);
    expect(uploadLines(raw)).not.toContain(`domain:${marked}`);
    expect(raw).toMatch(/# review:.*spam-shop-0\.shop.*press release/s);
    for (const host of ROBERT_HOSTS.slice(1)) {
      expect(raw).toContain(`domain:${host}`);
    }
    const cumulative = read(runRoot, "disavow-cumulative.txt");
    expect(uploadLines(cumulative)).not.toContain(`domain:${marked}`);
    const manifest = readJson(runRoot, "manifest.json");
    const summary = manifest.disavow_summary as { marks_ignored?: string[] };
    expect(summary.marks_ignored ?? []).toContain("not-a-candidate.test");
    rmSync(runRoot, { recursive: true, force: true });
  });
});

describe("build-disavow exact source hosts (criterion 4)", () => {
  test("subdomain hosts render exactly; parent domain is never collapsed", () => {
    const { runRoot, manifestPath } = writeRun(
      [
        { host: "bad.pages.dev", anchor: "casino backlinks telegram" },
        { host: "worse.pages.dev", anchor: "casino backlinks telegram" },
      ],
      { grades: { "bad.pages.dev": "critical", "worse.pages.dev": "critical" } },
    );
    const result = runBuilder(manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const lines = uploadLines(read(runRoot, "disavow.txt"));
    expect(lines.sort()).toEqual(["domain:bad.pages.dev", "domain:worse.pages.dev"]);
    const all = read(runRoot, "disavow.txt") + read(runRoot, "disavow-cumulative.txt");
    expect(all).not.toContain("domain:pages.dev");
    rmSync(runRoot, { recursive: true, force: true });
  });
});

describe("build-disavow protected domains and prior lines (criterion 5)", () => {
  test("protected host excluded with reason; prior lines carried; protected prior halts", () => {
    const protectedHost = ROBERT_HOSTS[0];
    // New candidate on a protected host: excluded, reason recorded.
    const first = robertRun({
      protectedDomains: [
        { host: protectedHost, scope: "host", reason: "partner placement" },
      ],
    });
    const ok = runBuilder(first.manifestPath);
    expect(`${ok.status}: ${ok.stderr.trim()}`).toBe("0: ");
    expect(uploadLines(read(first.runRoot, "disavow.txt"))).not.toContain(`domain:${protectedHost}`);
    const manifest = readJson(first.runRoot, "manifest.json");
    const summary = manifest.disavow_summary as {
      protected_exclusions: Array<{ host: string; reason: string }>;
    };
    expect(summary.protected_exclusions.some((e) => e.host === protectedHost && e.reason === "partner placement")).toBe(
      true,
    );
    // Builder guarantees the target host is protected even when the gate did not write it.
    const protectedDomains = manifest.protected_domains as Array<{ host: string }>;
    expect(protectedDomains.some((e) => e.host === SITE)).toBe(true);
    rmSync(first.runRoot, { recursive: true, force: true });

    // Prior lines carry verbatim into cumulative.
    const second = robertRun({
      priorPlace: {
        status: "uploaded",
        source: "legacy upload",
        date: "2026-05-01",
        lines: ["domain:earlier-spam.test", "# old comment", "domain:dup-ok.test"],
      },
    });
    const carried = runBuilder(second.manifestPath);
    expect(`${carried.status}: ${carried.stderr.trim()}`).toBe("0: ");
    const cumulative = read(second.runRoot, "disavow-cumulative.txt");
    expect(cumulative).toContain("domain:earlier-spam.test");
    expect(cumulative).toContain("# old comment");
    rmSync(second.runRoot, { recursive: true, force: true });

    // A prior line covering a protected host stops the build.
    const third = robertRun({
      priorPlace: {
        status: "uploaded",
        source: "legacy upload",
        date: "2026-05-01",
        lines: ["domain:legacy-good.test"],
      },
      protectedDomains: [{ host: "legacy-good.test", scope: "host", reason: "operator-marked good" }],
    });
    const halt = runBuilder(third.manifestPath);
    expect(halt.status).not.toBe(0);
    expect(halt.stderr).toContain("protected");
    rmSync(third.runRoot, { recursive: true, force: true });
  });
});

describe("build-disavow surge-only justification (criterion 6)", () => {
  test("surge evidence alone can never carry status justified", () => {
    const { runRoot, manifestPath } = robertRun({
      justification: { status: "justified", evidence: "coordinated-negative-seo-surge", notes: "surge" },
    });
    const result = runBuilder(manifestPath);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("surge");
    rmSync(runRoot, { recursive: true, force: true });
  });

  test("surge recorded as non-justified still runs with caveat", () => {
    const { runRoot, manifestPath } = robertRun({
      justification: { status: "unjustified-with-override", evidence: "coordinated-negative-seo-surge", notes: "" },
    });
    const result = runBuilder(manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const manifest = readJson(runRoot, "manifest.json");
    const disavow = manifest.disavow_summary as { upload_advice: string };
    expect(disavow.upload_advice).toBe("optional");
    rmSync(runRoot, { recursive: true, force: true });
  });
});

describe("build-disavow TLD review comments (criterion 7)", () => {
  test("corroborated TLD candidates render only as comments, never in upload files", () => {
    const tldHosts = Array.from({ length: 10 }, (_, i) => `host-${i}.spammytld`);
    const { runRoot, manifestPath } = writeRun(
      tldHosts.map((host) => ({ host, anchor: "casino backlinks telegram" })),
      {
        // One benign domain so the share is computable but still >= 95%.
        referringDomains: [...tldHosts],
        grades: Object.fromEntries(tldHosts.map((h) => [h, "high"])),
      },
    );
    const result = runBuilder(manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const tld = read(runRoot, "disavow-tld-aggressive.txt");
    expect(tld).toContain("spammytld");
    expect(uploadLines(tld)).toEqual([]);
    expect(tld).not.toContain("domain:spammytld");
    const disavow = read(runRoot, "disavow.txt") + read(runRoot, "disavow-cumulative.txt");
    expect(disavow).not.toContain("domain:spammytld");
    rmSync(runRoot, { recursive: true, force: true });
  });
});

describe("build-disavow rule data drives output (criterion 10)", () => {
  test("raising the host threshold in rules-adopted.yaml withholds the same rows", () => {
    const rules = readFileSync(RULES, "utf8");
    expect(rules).toContain("min_distinct_source_hosts");
    const mutated = rules.replace(/min_distinct_source_hosts:\s*\d+/, "min_distinct_source_hosts: 100");
    expect(mutated).not.toBe(rules);
    const { runRoot, manifestPath } = robertRun();
    const rulesPath = join(runRoot, "rules-mutated.yaml");
    writeFileSync(rulesPath, mutated, "utf8");
    const result = runBuilder(manifestPath, ["--rules-path", rulesPath]);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    expect(uploadLines(read(runRoot, "disavow.txt"))).toEqual([]);
    rmSync(runRoot, { recursive: true, force: true });
  });
});

test("F2: contract-shaped PatentFinding topicality evidence corroborates exact hosts", () => {
  const run: ReturnType<typeof writeRun> = writeRun(
    [
      { host: "off-topic.test", anchor: "furnace repair" },
      { host: "mismatched.blog", anchor: "furnace repair" },
    ],
    {
      topicality: [
        {
          finding_id: "f2-repro-1",
          detector_id: "patent-source-topicality",
          citation_keys: ["us-7603345", "us-10235423"],
          caveats: ["fixture caveat"],
          severity: "low",
          scope: "target",
          pattern_name: "off-topic source placement",
          evidence: {
            anchor_rows: [],
            referring_domain_rows: [
              {
                domain: "mismatched.blog",
                domain_rating: 30,
                links_to_target: 1,
                first_seen: "2026-10-01T00:00:00Z",
                last_seen: "2026-10-10T00:00:00Z",
                traffic_domain: null,
                is_spam: false,
                extra: {},
              },
            ],
            backlink_rows: [
              {
                link_id: "link-f2",
                url_from: "https://off-topic.test/post",
                url_from_domain: "off-topic.test",
                url_to: `https://${SITE}/`,
                anchor: "furnace repair",
                link_type: "text",
                rel_attributes: { nofollow: false, ugc: false, sponsored: false },
                is_redirect: false,
                is_spam: null,
                domain_rating_source: 30,
                url_rating_source: 5,
                traffic: null,
                first_seen_link: "2026-10-01T00:00:00Z",
                last_visited: "2026-10-10T00:00:00Z",
                last_seen: "2026-10-10T00:00:00Z",
                link_status: "Live",
                snippet_left: "",
                snippet_right: "",
                extra: {},
              },
            ],
            metrics: { flagged_count: 2, match_score: 0.1, cosine_threshold: 0.2 },
          },
        },
      ],
    },
  );
  try {
    const result: Spawned = runBuilder(run.manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    expect(uploadLines(read(run.runRoot, "disavow.txt")).sort()).toEqual(
      ["domain:mismatched.blog", "domain:off-topic.test"],
    );
    const manifest: Record<string, unknown> = readJson(run.runRoot, "manifest.json");
    const disavow = manifest.disavow_summary as {
      rendered_candidates: Array<{ host: string; detector_ids: string[]; rule_ids: string[] }>;
    };
    for (const host of ["off-topic.test", "mismatched.blog"]) {
      const c = disavow.rendered_candidates.find((c) => c.host === host);
      expect(c?.detector_ids).toEqual(["08", "16"]);
      expect(c?.rule_ids).toContain("topicality-corroborated");
    }
  } finally {
    rmSync(resolve(run.runRoot, "../../../.."), { recursive: true });
  }
});

test("F3: prior domain coverage cannot include a protected subdomain", () => {
  const run: ReturnType<typeof writeRun> = writeRun([], {
    protectedDomains: [{ host: "good.partner.test", scope: "host", reason: "partner placement" }],
    priorPlace: {
      status: "uploaded",
      source: "legacy upload",
      date: "2026-05-01",
      lines: ["domain:partner.test"],
    },
  });
  try {
    const result: Spawned = runBuilder(run.manifestPath);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("protected-prior-conflict");
    const place = join(resolve(run.runRoot, "../../.."), SITE, "disavow");
    writeFileSync(join(place, "prior.txt"), "https://partner.test/specific-page\n");
    const urlResult: Spawned = runBuilder(run.manifestPath);
    expect(`${urlResult.status}: ${urlResult.stderr.trim()}`).toBe("0: ");
  } finally {
    rmSync(resolve(run.runRoot, "../../../.."), { recursive: true });
  }
});

test("F4: URL anchors do not switch corroborated domain candidates to URL entries", () => {
  const run: ReturnType<typeof writeRun> = writeRun(
    [{ host: "spam-vendor.test", anchor: "https://casino-backlinks-telegram.test/" }],
    { grades: { "spam-vendor.test": "high" } },
  );
  try {
    const result: Spawned = runBuilder(run.manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    expect(uploadLines(read(run.runRoot, "disavow.txt"))).toEqual(["domain:spam-vendor.test"]);
    expect(uploadLines(read(run.runRoot, "disavow-cumulative.txt"))).toEqual(["domain:spam-vendor.test"]);
  } finally {
    rmSync(resolve(run.runRoot, "../../../.."), { recursive: true });
  }
});

test("F5: bare-domain URL-only anchors cannot trigger mass-spam escalation", () => {
  const anchor: string = `${Array.from({ length: 4 }, () => "a".repeat(50)).join(".")}.test`;
  const hosts: string[] = ROBERT_HOSTS.slice(0, 10);
  const run: ReturnType<typeof writeRun> = writeRun(
    hosts.map((host) => ({ host, anchor })),
    { grades: Object.fromEntries(hosts.map((host) => [host, "high"])) },
  );
  try {
    const result: Spawned = runBuilder(run.manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    expect(uploadLines(read(run.runRoot, "disavow.txt"))).toEqual([]);
  } finally {
    rmSync(resolve(run.runRoot, "../../../.."), { recursive: true });
  }
});

test("F6: cumulative entries preserve the first prior spelling per normalized identity", () => {
  const run: ReturnType<typeof writeRun> = writeRun(
    [{ host: "spam-vendor.test", anchor: "casino backlinks telegram" }],
    {
      grades: { "spam-vendor.test": "high" },
      priorPlace: {
        status: "uploaded",
        source: "legacy upload",
        date: "2026-05-01",
        lines: ["domain:SPAM-VENDOR.TEST", "https://OLD-SPAM.test/post", "https://old-spam.test/post"],
      },
    },
  );
  try {
    const result: Spawned = runBuilder(run.manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    expect(uploadLines(read(run.runRoot, "disavow-cumulative.txt")).sort()).toEqual(
      ["domain:SPAM-VENDOR.TEST", "https://OLD-SPAM.test/post"].sort(),
    );
    const manifest: Record<string, unknown> = readJson(run.runRoot, "manifest.json");
    expect((manifest.disavow_summary as { cumulative_count: number }).cumulative_count).toBe(2);
  } finally {
    rmSync(resolve(run.runRoot, "../../../.."), { recursive: true });
  }
});

/** spam-list-markdown: spam-signal kits under an alternate directory. */
const KIT_LF = join(
  repoRoot,
  ".claude",
  "skills",
  "test-audit-backlink-portfolio",
  "kit",
  "spam-signals",
);

const crlfDir = (sourceDir: string): string => {
  const dest = mkdtempSync(join(tmpdir(), "spam-signals-crlf-"));
  for (const name of readdirSync(sourceDir)) {
    if (!name.endsWith(".md")) continue;
    const text = readFileSync(join(sourceDir, name), "utf8").replace(/\r\n/g, "\n").replace(/\n/g, "\r\n");
    writeFileSync(join(dest, name), text, "utf8");
  }
  return dest;
};

const OUTPUT_FILES = [
  "disavow.txt",
  "disavow-tld-aggressive.txt",
  "disavow-cumulative.txt",
  "raw/toxic-links.csv",
  "raw/toxic-links-summary.json",
  "manifest.json",
];

const buildWithKit = (kitDir?: string): { root: string; runRoot: string; result: Spawned } => {
  const run = writeRun(
    [{ host: "spam-vendor.test", anchor: "casino backlinks telegram" }],
    { grades: { "spam-vendor.test": "high" } },
  );
  const root = resolve(run.runRoot, "../../..");
  const args = kitDir === undefined ? [] : ["--spam-signals-path", kitDir];
  return { root, runRoot: run.runRoot, result: runBuilder(run.manifestPath, args) };
};

const KIT_FRONT = `---
source_type: spam_signal
citation_key: spam-signal-test-family
citation_string: "fixture"
signal_family: test
provenance:
  - fixture
---

`;

const kitFile = (listFence: string, opts: { pre?: string; post?: string } = {}): string =>
  `${KIT_FRONT}# Test Family\n\n${opts.pre ?? ""}## Detection list\n${listFence}## Provenance\n\n- fixture\n${opts.post ?? ""}`;

describe("spam-signal detection list (spam-list-markdown)", () => {
  test("CRLF spam-signal kits produce byte-identical classification and disavow output to LF", () => {
    const crlf = crlfDir(KIT_LF);
    const run = buildWithKit(crlf);
    try {
      expect(`${run.result.status}: ${run.result.stderr.trim()}`).toBe("0: ");
      const toxic = read(run.runRoot, "raw/toxic-links.csv");
      expect(toxic).toContain("spam-signal:");
      expect(uploadLines(read(run.runRoot, "disavow.txt"))).toEqual(["domain:spam-vendor.test"]);
      const crlfOutputs = OUTPUT_FILES.map((rel) => read(run.runRoot, rel));
      const lf = buildWithKit();
      try {
        expect(`${lf.result.status}: ${lf.result.stderr.trim()}`).toBe("0: ");
        const lfOutputs = OUTPUT_FILES.map((rel) => read(lf.runRoot, rel));
        expect({ file: "outputs", equal: JSON.stringify(crlfOutputs) === JSON.stringify(lfOutputs) }).toEqual({
          file: "outputs",
          equal: true,
        });
      } finally {
        rmSync(lf.root, { recursive: true, force: true });
      }
    } finally {
      rmSync(run.root, { recursive: true, force: true });
      rmSync(crlf, { recursive: true, force: true });
    }
  });

  test.skipIf(process.env.SPAM_CRLF_COPY === "1")(
    "the four backlink checks pass on an isolated copy whose spam-signal kits are CRLF",
    () => {
      const copy = mkdtempSync(join(tmpdir(), "spam-list-crlf-tree-"));
      cpSync(join(repoRoot, ".claude"), join(copy, ".claude"), { recursive: true });
      cpSync(join(repoRoot, "package.json"), join(copy, "package.json"));
      symlinkSync(join(repoRoot, "node_modules"), join(copy, "node_modules"));
      const kitDir = join(copy, ".claude", "skills", "test-audit-backlink-portfolio", "kit", "spam-signals");
      for (const name of readdirSync(kitDir)) {
        if (!name.endsWith(".md")) continue;
        const path = join(kitDir, name);
        writeFileSync(path, readFileSync(path, "utf8").replace(/\r\n/g, "\n").replace(/\n/g, "\r\n"), "utf8");
      }
      const commands: Array<{ name: string; argv: string[] }> = [
        {
          name: "test:backlink-toxicity-spam-kits",
          argv: [
            "python3",
            ".claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py",
          ],
        },
        {
          name: "test:backlink-disavow-build",
          argv: ["bun", "test", "--isolate", "./.claude/skills/test-audit-backlink-portfolio/test/disavow-build.test.ts"],
        },
        {
          name: "test:backlink-disavow-tail-build",
          argv: [
            "python3",
            ".claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py",
          ],
        },
        {
          name: "test:backlink-audit-spine",
          argv: ["bun", "test", "--isolate", "./.claude/hooks/tests/backlink-audit-spine.test.ts"],
        },
      ];
      try {
        for (const { name, argv } of commands) {
          const result = Bun.spawnSync(argv, {
            cwd: copy,
            env: { ...process.env, SPAM_CRLF_COPY: "1" },
            stdout: "pipe",
            stderr: "pipe",
          });
          const tail = `${result.stdout.toString()}\n${result.stderr.toString()}`.trimEnd().split("\n").slice(-8).join("\n");
          expect({ name, exit: result.exitCode, tail: result.exitCode === 0 ? "" : tail }).toEqual({
            name,
            exit: 0,
            tail: "",
          });
        }
      } finally {
        rmSync(copy, { recursive: true, force: true });
      }
    },
    180_000,
  );

  test("a kit file whose Detection list has no text fence, or an empty one, refuses with kit_resolution_miss", () => {
    const cases: Array<{ name: string; content: string }> = [
      {
        name: "no Detection list section",
        content: `${KIT_FRONT}# Test Family\n\n## Examples\n\n\`\`\`text\nignored\n\`\`\`\n\n## Provenance\n\n- fixture\n`,
      },
      { name: "heading but no fence", content: kitFile("\nplain prose only, no fence\n\n") },
      { name: "empty text fence", content: kitFile("\n\`\`\`text\n\`\`\`\n") },
      { name: "whitespace-only text fence", content: kitFile("\n\`\`\`text\n   \n\`\`\`\n") },
    ];
    for (const { name, content } of cases) {
      const kit = mkdtempSync(join(tmpdir(), "spam-kit-mutant-"));
      writeFileSync(join(kit, "test-family.md"), content, "utf8");
      const run = buildWithKit(kit);
      expect({ name, status: run.result.status }).toEqual({ name, status: 2 });
      expect(run.result.stderr).toContain("kit_resolution_miss");
      expect(run.result.stderr).toContain("test-family.md");
      rmSync(run.root, { recursive: true, force: true });
      rmSync(kit, { recursive: true, force: true });
    }
  });

  test("a text fence outside the Detection list section is never read as the list", () => {
    const listFence = "\n\`\`\`text\nquux anchor phrase\n\`\`\`\n";
    const strayFence = "## Examples\n\n\`\`\`text\nstray fence signal\n\`\`\`\n\n";
    const seeds: Array<{ host: string; anchor: string }> = [
      { host: "stray-host.test", anchor: "stray fence signal" },
      { host: "list-host.test", anchor: "quux anchor phrase" },
    ];
    const grades = { "stray-host.test": "high", "list-host.test": "high" };
    for (const where of ["before", "after"] as const) {
      const kit = mkdtempSync(join(tmpdir(), "spam-kit-stray-"));
      const content =
        where === "before"
          ? kitFile(listFence, { pre: strayFence })
          : kitFile(listFence, { post: strayFence });
      writeFileSync(join(kit, "test-family.md"), content, "utf8");
      const run = writeRun(seeds, { grades });
      const result = runBuilder(run.manifestPath, ["--spam-signals-path", kit]);
      expect(`${where}: ${result.status}: ${result.stderr.trim()}`).toBe(`${where}: 0: `);
      expect(read(run.runRoot, "raw/toxic-links.csv")).toContain("spam-signal:spam-signal-test-family");
      expect({ where, lines: uploadLines(read(run.runRoot, "disavow.txt")) }).toEqual({
        where,
        lines: ["domain:list-host.test"],
      });
      rmSync(resolve(run.runRoot, "../../.."), { recursive: true, force: true });
      rmSync(kit, { recursive: true, force: true });
    }
  });
});

test("F8: benign full-export hosts count in the TLD share denominator", () => {
  const spamHosts: string[] = Array.from({ length: 5 }, (_, index) => `spam-${index}.shop`);
  const benignHosts: string[] = Array.from({ length: 95 }, (_, index) => `editorial-${index}.shop`);
  const run: ReturnType<typeof writeRun> = writeRun(
    [...spamHosts.map((host) => ({ host, anchor: "casino backlinks telegram" })),
      ...benignHosts.map((host) => ({ host, anchor: "Fixture Target", firstSeen: "2020-01-01T00:00:00Z" }))],
    { grades: Object.fromEntries(spamHosts.map((host) => [host, "high"])) },
  );
  try {
    const result: Spawned = runBuilder(run.manifestPath);
    expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
    const manifest: Record<string, unknown> = readJson(run.runRoot, "manifest.json");
    expect((manifest.disavow_summary as { tld_review: object[] }).tld_review).toEqual([]);
    expect(read(run.runRoot, "disavow-tld-aggressive.txt")).not.toContain("# tld:");
  } finally {
    rmSync(resolve(run.runRoot, "../../../.."), { recursive: true });
  }
});

describe("build-disavow fixed prior place (prior-disavow-lookup)", () => {
  test("prior.txt under seo/<site>/disavow/ carries verbatim and the header names status and source", () => {
    const run = writeRun(
      [{ host: "spam-vendor.test", anchor: "casino backlinks telegram" }],
      {
        grades: { "spam-vendor.test": "high" },
        priorPlace: {
          status: "uploaded",
          source: "google-search-console",
          date: "2026-09-01",
          lines: ["# submitted 2026-09-01", "domain:earlier-spam.test"],
        },
      },
    );
    try {
      const result: Spawned = runBuilder(run.manifestPath);
      expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
      const cumulative = read(run.runRoot, "disavow-cumulative.txt");
      expect(cumulative).toContain("# prior status: uploaded");
      expect(cumulative).toContain("# prior source: google-search-console");
      expect(cumulative).toContain("domain:earlier-spam.test");
      expect(cumulative).toContain("domain:spam-vendor.test");
      const manifest: Record<string, unknown> = readJson(run.runRoot, "manifest.json");
      const summary = manifest.disavow_summary as { prior_status: string; prior_source: string };
      expect(summary.prior_status).toBe("uploaded");
      expect(summary.prior_source).toBe("google-search-console");
    } finally {
      rmSync(resolve(run.runRoot, "../../../.."), { recursive: true });
    }
  });

  test("a sibling run folder's disavow.txt is ignored", () => {
    const run = writeRun([], {
      decoyRunLines: ["domain:decoy-from-folder.test"],
    });
    try {
      const result: Spawned = runBuilder(run.manifestPath);
      expect(`${result.status}: ${result.stderr.trim()}`).toBe("0: ");
      expect(read(run.runRoot, "disavow-cumulative.txt")).not.toContain("decoy-from-folder.test");
    } finally {
      rmSync(resolve(run.runRoot, "../../../.."), { recursive: true });
    }
  });

  test("--prior-file is no longer accepted", () => {
    const run = writeRun([], { prior: ["domain:ignored.test"] });
    try {
      const result: Spawned = runBuilder(run.manifestPath, ["--prior-file", run.priorPath]);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain("--prior-file");
    } finally {
      rmSync(resolve(run.runRoot, "../../../.."), { recursive: true });
    }
  });
});
