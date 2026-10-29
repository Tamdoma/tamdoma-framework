/**
 * proposal-boundary.test.ts — cadence-ideation criterion tests for the
 * proposal boundary (brief done-criteria 2-6). Each case regenerates the
 * drip fixture into a private tmpdir, upgrades it to the canonical
 * post-retirement surface (no approved-pool envelopes, no canned-llm-output,
 * pool path keys dropped, citations at 00-network/citations.json), authors a
 * recorded proposal at the canonical path, then mutates one aspect.
 */

import { createHash } from "crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join, resolve } from "path";
import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "bun";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import type { NetworkConfig } from "../scripts/proposal-inputs";

const REPO = resolve(import.meta.dir, "..", "..", "..", "..");
const ENGINE = join(REPO, ".claude", "skills", "write-satellite-publish-cadence", "scripts", "run-drip-cadence.ts");
const REGENERATE = join(REPO, ".claude", "skills", "write-satellite-publish-cadence", "scripts", "regenerate-fixture.ts");
const NETWORK_ID = "fixture-drip-2026-q2";
const FIXED_NOW = "2026-05-20T00:00:00.000Z";

const scratchRoots: string[] = [];
afterAll(() => {
  for (const root of scratchRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const CONTROL_KEYS = [
  "quarter_length_days",
  "new_article_count_per_quarter",
  "refresh_cap_per_page_days",
  "internal_link_count_per_quarter",
  "internal_link_recency_window_days",
  "outbound_authority_count_per_quarter",
  "dilutor_refresh_quarter_days",
  "banned_outbound_domains"
] as const;

const CITATIONS = [
  { url: "https://energy.gov/example", title: "Home energy guidance", source_url: "https://energy.gov/example", observed_at: "2026-05-01", publisher: "Energy" },
  { url: "https://weather.gov/example", title: "Weather guidance", source_url: "https://research.example/weather", observed_at: "2026-05-01", publisher: "Weather" },
  { url: "https://epa.gov/example", title: "Indoor air quality", source_url: "https://research.example/epa", observed_at: "2026-05-01", publisher: "EPA" },
  { url: "https://energy.gov/other", title: "Energy savings", source_url: "https://research.example/energy-savings", observed_at: "2026-05-01", publisher: "Energy" },
  { url: "https://offsite.example/ranked", title: "Ranked resource", source_url: "https://research.example/ranked", observed_at: "2026-05-01", publisher: "Ranked" }
] as const;
const FIT_URLS = ["https://weather.gov/example", "https://epa.gov/example"] as const;

type ProposalSite = {
  site_id: string;
  output_mode: "full" | "typed_empty";
  persona_id: string;
  persona_schema_version: string;
  paused_reason?: string;
  halt_evidence?: string;
  new_articles: readonly Record<string, unknown>[];
  refresh_without_rewrite: readonly Record<string, unknown>[];
  internal_links: readonly Record<string, unknown>[];
  outbound_authority_links: readonly Record<string, unknown>[];
  dilutor_refreshes: readonly Record<string, unknown>[];
};
type Proposal = {
  _schema_version: "1.0.0";
  network_id: string;
  generated_at: string;
  producer: { skill: string; skill_version: string; model_used: string };
  input_binding: { config_hash: string; ledger_updated_at: string };
  sites: ProposalSite[];
};

const pathsFor = (fixtureRoot: string) => {
  const controlRoot = join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", NETWORK_ID);
  const artifactRoot = join(fixtureRoot, "seo", "satellite-network", NETWORK_ID);
  return {
    fixtureRoot,
    controlRoot,
    artifactRoot,
    configPath: join(controlRoot, "satellite-network-config.json"),
    ledgerPath: join(controlRoot, "ledger.json"),
    proposalPath: join(controlRoot, "drip-proposal.json"),
    logPath: join(controlRoot, "drip-cadence.log.jsonl"),
    citationsPath: join(artifactRoot, "00-network", "citations.json"),
    siteRoot: (siteId: string): string => join(artifactRoot, siteId)
  };
};

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const writeJson = (path: string, value: unknown): void => {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
};

const envFor = (fixtureRoot: string): Record<string, string> => ({
  ...process.env,
  CLAUDE_PROJECT_DIR: fixtureRoot,
  TAMDOMA_TEST_SPEC_ROOT: join(fixtureRoot, ".spec"),
  DRIP_CADENCE_FIXTURE_NOW: FIXED_NOW
});

const runEngine = (fixtureRoot: string, args: readonly string[]): { exitCode: number; output: string; stdout: string } => {
  const result = spawnSync(["bun", ENGINE, "--network-id", NETWORK_ID, ...args], {
    cwd: REPO,
    env: envFor(fixtureRoot),
    stdout: "pipe",
    stderr: "pipe"
  });
  return {
    exitCode: result.exitCode ?? 1,
    stdout: result.stdout.toString(),
    output: `${result.stdout.toString()}\n${result.stderr.toString()}`
  };
};

const hashFile = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");

// The regenerated fixture is the pre-retirement shape (pool envelopes, canned
// dir, legacy drip-history). upgradeToProposalSurface removes everything the
// leaf retires so the engine sees only canonical inputs.
const upgradeToProposalSurface = (fixtureRoot: string): void => {
  const p = pathsFor(fixtureRoot);
  const config = readJson<Record<string, unknown> & { drip_cadence: Record<string, unknown> }>(p.configPath);
  delete config.drip_cadence.approved_authority_pool_path;
  delete config.drip_cadence.approved_dilutor_pool_path;
  writeJson(p.configPath, config);
  const ledger = readJson<Record<string, unknown>>(p.ledgerPath);
  ledger.config_hash = sha256(stableJsonForHash(config as never));
  writeJson(p.ledgerPath, ledger);
  rmSync(join(p.controlRoot, "approved-authority-pool.json"), { force: true });
  rmSync(join(p.controlRoot, "approved-dilutor-pool.json"), { force: true });
  rmSync(join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", "canned-llm-output"), { recursive: true, force: true });
  rmSync(join(p.artifactRoot, "site-1", "09-maintenance", "drip-history.json"), { force: true });
  writeJson(p.citationsPath, { _schema_version: "1.0.0", citations: CITATIONS });
};

const buildFixture = (): string => {
  const scratch = mkdtempSync(join(tmpdir(), "drip-proposal-"));
  scratchRoots.push(scratch);
  const fixtureRoot = join(scratch, "fixture");
  mkdirSync(fixtureRoot, { recursive: true });
  const replayDir = join(scratch, "replay-canned");
  mkdirSync(replayDir, { recursive: true });
  const regen = spawnSync(["bun", REGENERATE, fixtureRoot, replayDir], { cwd: REPO, stdout: "pipe", stderr: "pipe" });
  if (regen.exitCode !== 0) throw new Error(`regenerate-fixture failed\n${regen.stdout.toString()}\n${regen.stderr.toString()}`);
  upgradeToProposalSurface(fixtureRoot);
  return fixtureRoot;
};

const fullSite = (siteId: string): ProposalSite => ({
  site_id: siteId,
  output_mode: "full",
  persona_id: `${siteId}-persona`,
  persona_schema_version: "1.0.0",
  new_articles: [
    {
      idea_id: `${siteId}-new-1`,
      subject: "Seasonal maintenance planning",
      title: `${siteId} seasonal planning guide`,
      slug: `${siteId}-seasonal-planning-guide`,
      page_kind: "article",
      group: "hvac maintenance",
      topic_tags: ["hvac"],
      rationale: "Extends coverage.",
      dilutor_fit: FIT_URLS.map((url) => ({ url, title: "fit pick", source_url: "https://research.example/fit", rationale: "Fit for the topic." }))
    }
  ],
  refresh_without_rewrite: [
    { idea_id: `${siteId}-refresh-1`, page_id: "repair", angle: "Add a comparison note.", rationale: "Freshness." }
  ],
  internal_links: [
    { idea_id: `${siteId}-internal-1`, source_page_id: "home", target_page_id: "repair", anchor_text_options: ["repair guide"], topical_authority_rationale: "Related pages." }
  ],
  outbound_authority_links: [
    { idea_id: `${siteId}-authority-1`, source_page_id: "home", target_url: "https://energy.gov/example", anchor_text_options: ["energy guidance"], authority_rationale: "Authority reference.", source_url: "https://energy.gov/example" }
  ],
  dilutor_refreshes: [
    {
      idea_id: `${siteId}-dilutor-1`,
      replace_url: "https://old-dilutor.example/resource",
      candidates: [
        { url: "https://weather.gov/example", title: "Weather guidance", source_url: "https://research.example/weather", rationale: "Suitable." },
        { url: "https://epa.gov/example", title: "Indoor air quality", source_url: "https://research.example/epa", rationale: "Suitable." }
      ],
      rationale: "Refresh stale dilutor."
    }
  ]
});

const validProposal = (fixtureRoot: string): Proposal => {
  const p = pathsFor(fixtureRoot);
  const ledger = readJson<{ config_hash: string; updated_at: string }>(p.ledgerPath);
  return {
    _schema_version: "1.0.0",
    network_id: NETWORK_ID,
    generated_at: FIXED_NOW,
    producer: { skill: "write-satellite-publish-cadence", skill_version: "0.1.0", model_used: "claude-sonnet-5-5" },
    input_binding: { config_hash: ledger.config_hash, ledger_updated_at: ledger.updated_at },
    sites: [
      fullSite("site-1"),
      fullSite("site-2"),
      { site_id: "site-3", output_mode: "typed_empty", persona_id: "site-3-persona", persona_schema_version: "1.0.0", paused_reason: "live/paused", new_articles: [], refresh_without_rewrite: [], internal_links: [], outbound_authority_links: [], dilutor_refreshes: [] },
      { site_id: "site-5", output_mode: "typed_empty", persona_id: "site-5-persona", persona_schema_version: "1.0.0", halt_evidence: "halted/active", new_articles: [], refresh_without_rewrite: [], internal_links: [], outbound_authority_links: [], dilutor_refreshes: [] },
      fullSite("site-9")
    ]
  };
};

const writeProposal = (fixtureRoot: string, proposal: unknown): void => {
  writeJson(pathsFor(fixtureRoot).proposalPath, proposal);
};

const mutateSite = (proposal: Proposal, siteId: string, fn: (site: ProposalSite) => ProposalSite): Proposal => ({
  ...proposal,
  sites: proposal.sites.map((site) => (site.site_id === siteId ? fn(site) : site))
});

type LedgerDoc = {
  config_hash: string;
  updated_at: string;
  update_cycles?: { cycle_id: string; opened_at: string; sites: { site_id: string; ideas: { idea: { kind: string; idea_id: string; replace_url?: string; candidate_urls?: string[] }; outcome: { status: string } }[] }[] }[] | null;
  drip_history?: { site_id: string; published_at: string; artifact_path: string; suggested_at?: string; suggestions?: { refresh_page_ids?: string[] }; notes: string }[] | null;
  sites: { site_id: string; drip_state: string; drip_last_run_ts: string | null }[];
};

describe("proposal boundary (criteria 2-6)", () => {
  test("appended fit counts respect the network minimum and maximum", () => {
    for (const count of [1, 3]) {
      const root: string = buildFixture();
      const p: ReturnType<typeof pathsFor> = pathsFor(root);
      const config: NetworkConfig = readJson<NetworkConfig>(p.configPath);
      const bounded: NetworkConfig & { readonly dilutor_count_range: { readonly min: number; readonly max: number } } = {
        ...config,
        dilutor_count_range: { min: 2, max: 2 }
      };
      writeJson(p.configPath, bounded);
      const ledger: LedgerDoc = readJson<LedgerDoc>(p.ledgerPath);
      writeJson(p.ledgerPath, { ...ledger, config_hash: sha256(stableJsonForHash(bounded as never)) });
      const proposal: Proposal = mutateSite(validProposal(root), "site-1", (site) => ({
        ...site,
        new_articles: site.new_articles.map((idea) => ({
          ...idea,
          dilutor_fit: CITATIONS.slice(0, count).map(({ url, title, source_url }) => ({ url, title, source_url, rationale: "Fits the topic." }))
        }))
      }));
      writeProposal(root, proposal);
      const before: string = hashFile(p.ledgerPath);
      const run: ReturnType<typeof runEngine> = runEngine(root, ["--apply"]);
      expect(run.exitCode, run.output).not.toBe(0);
      expect(run.output).toContain("CAP_OVERFLOW");
      expect(run.output).toContain("dilutor_fit");
      expect(hashFile(p.ledgerPath)).toBe(before);
    }
  });

  test("handed-off-only apply records recency without opening a cycle", () => {
    const root: string = buildFixture();
    const p: ReturnType<typeof pathsFor> = pathsFor(root);
    const initial: LedgerDoc = readJson<LedgerDoc>(p.ledgerPath);
    writeJson(p.ledgerPath, {
      ...initial,
      sites: initial.sites.map((site) => ["site-1", "site-2"].includes(site.site_id) ? { ...site, drip_state: "archived" } : site)
    });
    const proposal: Proposal = validProposal(root);
    writeProposal(root, { ...proposal, sites: proposal.sites.filter((site) => !["site-1", "site-2"].includes(site.site_id)) });
    const before: string = hashFile(p.ledgerPath);
    expect(runEngine(root, ["--dry-run"]).exitCode).toBe(0);
    expect(runEngine(root, []).exitCode).toBe(0);
    expect(hashFile(p.ledgerPath)).toBe(before);
    const apply: ReturnType<typeof runEngine> = runEngine(root, ["--apply"]);
    expect(apply.exitCode, apply.output).toBe(0);
    const ledger: LedgerDoc = readJson<LedgerDoc>(p.ledgerPath);
    expect(ledger.update_cycles ?? []).toHaveLength(0);
    expect(ledger.drip_history).toHaveLength(1);
    expect(ledger.drip_history![0].suggestions!.refresh_page_ids).toEqual(["repair"]);
    expect(ledger.drip_history![0].suggested_at).toBe(FIXED_NOW);
    const bound: Proposal = { ...proposal, input_binding: { ...proposal.input_binding, ledger_updated_at: ledger.updated_at } };
    writeProposal(root, { ...bound, sites: bound.sites.filter((site) => !["site-1", "site-2"].includes(site.site_id)) });
    const committed: string = hashFile(p.ledgerPath);
    const repeat: ReturnType<typeof runEngine> = runEngine(root, ["--apply"]);
    expect(repeat.exitCode, repeat.output).not.toBe(0);
    expect(repeat.output).toContain("RECENCY_VIOLATION");
    expect(hashFile(p.ledgerPath)).toBe(committed);
  });

  test("valid recorded proposal validates, commits cycle and stamps handed-off drip_history", () => {
    const root = buildFixture();
    const p = pathsFor(root);
    const proposal = validProposal(root);
    writeProposal(root, proposal);
    const dry = runEngine(root, ["--dry-run"]);
    expect(dry.exitCode, dry.output).toBe(0);
    const apply = runEngine(root, ["--apply"]);
    expect(apply.exitCode, apply.output).toBe(0);
    expect(apply.stdout).toMatch(/cycle_id=[^n]/);
    const ledger = readJson<LedgerDoc>(p.ledgerPath);
    const cycle = ledger.update_cycles?.[0];
    expect(cycle).toBeDefined();
    const members = cycle!.sites.map((site) => site.site_id).sort();
    expect(members).toEqual(["site-1", "site-2"]);
    const site1Swap = cycle!.sites[0].ideas.find((entry) => entry.idea.kind === "dilutor_refresh");
    expect(site1Swap?.idea.candidate_urls).toEqual(["https://weather.gov/example", "https://epa.gov/example"]);
    const history = ledger.drip_history ?? [];
    expect(history.some((entry) => entry.site_id === "site-9" && entry.suggested_at === FIXED_NOW)).toBe(true);
    const logLine = JSON.parse(readFileSync(p.logPath, "utf8").trim()) as Record<string, unknown>;
    expect(logLine.proposal_sha256).toBe(hashFile(p.proposalPath));
    expect(logLine.last_curated_at).toBeUndefined();
    expect(typeof (logLine.citation_sources as Record<string, string>)["https://weather.gov/example"]).toBe("string");
  });

  test("a missing proposal fails MISSING_INPUT naming the file", () => {
    const root = buildFixture();
    const run = runEngine(root, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain("MISSING_INPUT");
    expect(run.output).toContain("drip-proposal.json");
  });

  test("schema-invalid proposal fails PROPOSAL_INVALID", () => {
    const root = buildFixture();
    writeProposal(root, { _schema_version: "1.0.0", network_id: NETWORK_ID });
    const run = runEngine(root, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain("PROPOSAL_INVALID");
  });

  test("stale binding fails PROPOSAL_BINDING_MISMATCH", () => {
    const root = buildFixture();
    const proposal = { ...validProposal(root), input_binding: { config_hash: "deadbeef", ledger_updated_at: "2020-01-01T00:00:00Z" } };
    writeProposal(root, proposal);
    const run = runEngine(root, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain("PROPOSAL_BINDING_MISMATCH");
  });

  test("mismatched site set fails PROPOSAL_SITE_MISMATCH", () => {
    const root = buildFixture();
    const proposal = validProposal(root);
    proposal.sites = proposal.sites.filter((site) => site.site_id !== "site-2");
    writeProposal(root, proposal);
    const run = runEngine(root, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain("PROPOSAL_SITE_MISMATCH");
  });

  test("off-topic citation rejected for appended fit and swap candidates", () => {
    for (const field of ["dilutor_fit", "candidates"] as const) {
      const root = buildFixture();
      const proposal = mutateSite(validProposal(root), "site-1", (site) => ({
        ...site,
        new_articles: site.new_articles.map((idea) =>
          field === "dilutor_fit"
            ? { ...idea, dilutor_fit: [{ url: "https://not-a-citation.example/x", title: "x", source_url: "https://x.example", rationale: "x" }] }
            : idea
        ),
        dilutor_refreshes: site.dilutor_refreshes.map((idea) =>
          field === "candidates"
            ? { ...idea, candidates: [{ url: "https://not-a-citation.example/x", title: "x", source_url: "https://x.example", rationale: "x" }] }
            : idea
        )
      }));
      writeProposal(root, proposal);
      const run = runEngine(root, ["--apply"]);
      expect(run.exitCode, `${field}: ${run.output}`).not.toBe(0);
      expect(run.output).toContain("UNKNOWN_CANDIDATE");
    }
  });

  test("banned and sibling domains refused", () => {
    const cases: readonly { patch: (idea: Record<string, unknown>) => Record<string, unknown>; code: string }[] = [
      { patch: () => ({ url: "https://banned.example/x", title: "x", source_url: "https://x.example", rationale: "x" }), code: "BANNED_DOMAIN_TARGET" },
      { patch: () => ({ url: "https://site-2.example/x", title: "x", source_url: "https://x.example", rationale: "x" }), code: "SATELLITE_SIBLING_TARGET" }
    ];
    for (const { patch, code } of cases) {
      const root = buildFixture();
      const proposal = mutateSite(validProposal(root), "site-1", (site) => ({
        ...site,
        outbound_authority_links: site.outbound_authority_links.map((idea) => ({ ...idea, target_url: patch({}).url }))
      }));
      writeProposal(root, proposal);
      const run = runEngine(root, ["--apply"]);
      expect(run.exitCode, `${code}: ${run.output}`).not.toBe(0);
      expect(run.output).toContain(code);
    }
  });

  test("self-target internal link and self-replacement dilutor refused", () => {
    const root = buildFixture();
    const proposal = mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      internal_links: [{ idea_id: "self-1", source_page_id: "home", target_page_id: "home", anchor_text_options: ["x"], topical_authority_rationale: "x" }]
    }));
    writeProposal(root, proposal);
    expect(runEngine(root, ["--apply"]).output).toContain("SELF_TARGET_INTERNAL_LINK");

    const root2 = buildFixture();
    const proposal2 = mutateSite(validProposal(root2), "site-1", (site) => ({
      ...site,
      dilutor_refreshes: [{ idea_id: "self-2", replace_url: "https://weather.gov/example", candidates: [{ url: "https://weather.gov/example", title: "x", source_url: "https://x.example", rationale: "x" }], rationale: "x" }]
    }));
    writeProposal(root2, proposal2);
    expect(runEngine(root2, ["--apply"]).output).toContain("SELF_REPLACEMENT_DILUTOR");
  });

  test("page identity: unknown refresh target refused", () => {
    const root = buildFixture();
    const proposal = mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      refresh_without_rewrite: [{ idea_id: "r-1", page_id: "no-such-page", angle: "x", rationale: "x" }]
    }));
    writeProposal(root, proposal);
    const run = runEngine(root, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain("PROPOSAL_PAGE_UNKNOWN");
    expect(run.output).toContain("no-such-page");
  });

  test("a committed refresh inside the cap is refused RECENCY_VIOLATION", () => {
    const root = buildFixture();
    const proposal = validProposal(root);
    writeProposal(root, proposal);
    expect(runEngine(root, ["--apply"]).exitCode).toBe(0);
    // Close the cycle so the open-cycle gate does not mask the recency check.
    const p = pathsFor(root);
    const ledger = readJson<LedgerDoc & Record<string, unknown>>(p.ledgerPath);
    const cycle = ledger.update_cycles![0];
    for (const site of cycle.sites) site.state = "deployed";
    writeJson(p.ledgerPath, ledger);
    // Re-suggest the same refresh inside refresh_cap_per_page_days.
    const second = validProposal(root);
    writeProposal(root, { ...second, generated_at: "2026-05-25T00:00:00.000Z" });
    const now2 = { ...envFor(root), DRIP_CADENCE_FIXTURE_NOW: "2026-05-25T00:00:00.000Z" };
    const run = spawnSync(["bun", ENGINE, "--network-id", NETWORK_ID, "--apply"], { cwd: REPO, env: now2, stdout: "pipe", stderr: "pipe" });
    const output = `${run.stdout.toString()}\n${run.stderr.toString()}`;
    expect(run.exitCode, output).not.toBe(0);
    expect(output).toContain("RECENCY_VIOLATION");
    expect(output).toContain("repair");
  });

  test("a dry run and a non-apply run never advance recency", () => {
    const root = buildFixture();
    writeProposal(root, validProposal(root));
    expect(runEngine(root, ["--dry-run"]).exitCode).toBe(0);
    expect(runEngine(root, []).exitCode).toBe(0);
    const p = pathsFor(root);
    const ledger = readJson<LedgerDoc>(p.ledgerPath);
    expect(ledger.update_cycles?.length ?? 0).toBe(0);
    expect(ledger.drip_history ?? null).toBeNull();
    // The identical proposal still validates: no recency state was recorded.
    const again = runEngine(root, ["--dry-run"]);
    expect(again.exitCode, again.output).toBe(0);
    const apply = runEngine(root, ["--apply"]);
    expect(apply.exitCode, apply.output).toBe(0);
  });

  test("audit entry carries provenance, citation sources and no curation dates", () => {
    const root = buildFixture();
    writeProposal(root, validProposal(root));
    expect(runEngine(root, ["--apply"]).exitCode).toBe(0);
    const p = pathsFor(root);
    const entry = JSON.parse(readFileSync(p.logPath, "utf8").trim()) as Record<string, unknown>;
    expect(entry.producer).toBeDefined();
    expect(JSON.stringify(entry)).not.toContain("last_curated_at");
  });
});

// Criterion 6: every refusal the caller may retry leaves ledger.json and
// drip-cadence.log.jsonl byte-unchanged. The log is pre-seeded by a non-apply
// engine run so the assertions cover an existing file, not only absence.
describe("producer-fixable refusals write nothing (criterion 6)", () => {
  const hashBoth = (p: ReturnType<typeof pathsFor>): { ledger: string; log: string | null } => ({
    ledger: hashFile(p.ledgerPath),
    log: existsSync(p.logPath) ? hashFile(p.logPath) : null
  });

  // Seed the log with one successful non-apply run, then refuse.
  const seededFixture = (): { root: string; p: ReturnType<typeof pathsFor> } => {
    const root = buildFixture();
    const p = pathsFor(root);
    writeProposal(root, validProposal(root));
    expect(runEngine(root, []).exitCode).toBe(0);
    expect(existsSync(p.logPath)).toBe(true);
    return { root, p };
  };

  const expectRefusalWritesNothing = (
    root: string,
    p: ReturnType<typeof pathsFor>,
    code: string,
    detail: string
  ): void => {
    const before = hashBoth(p);
    const run = runEngine(root, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain(code);
    if (detail !== "") expect(run.output).toContain(detail);
    expect(hashBoth(p)).toEqual(before);
  };

  test("MISSING_INPUT naming drip-proposal.json leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    rmSync(p.proposalPath);
    expectRefusalWritesNothing(root, p, "MISSING_INPUT", "drip-proposal.json");
  });

  test("PROPOSAL_INVALID (parse and schema) leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    writeFileSync(p.proposalPath, "not json{");
    expectRefusalWritesNothing(root, p, "PROPOSAL_INVALID", "drip-proposal.json");
    writeProposal(root, { _schema_version: "1.0.0", network_id: NETWORK_ID });
    expectRefusalWritesNothing(root, p, "PROPOSAL_INVALID", "");
  });

  test("NETWORK_ID_MISMATCH (proposal) leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    writeProposal(root, { ...validProposal(root), network_id: "other-network" });
    expectRefusalWritesNothing(root, p, "NETWORK_ID_MISMATCH", "proposal network_id");
  });

  test("PROPOSAL_BINDING_MISMATCH leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    const proposal = validProposal(root);
    proposal.input_binding = { config_hash: "deadbeef", ledger_updated_at: "2020-01-01T00:00:00Z" };
    writeProposal(root, proposal);
    expectRefusalWritesNothing(root, p, "PROPOSAL_BINDING_MISMATCH", "");
  });

  test("PROPOSAL_SITE_MISMATCH leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    const proposal = validProposal(root);
    proposal.sites = proposal.sites.filter((site) => site.site_id !== "site-2");
    writeProposal(root, proposal);
    expectRefusalWritesNothing(root, p, "PROPOSAL_SITE_MISMATCH", "site-2");
    const wrong = validProposal(root);
    wrong.sites = wrong.sites.map((site) =>
      site.site_id === "site-3" ? { ...site, output_mode: "full" as const } : site
    );
    writeProposal(root, wrong);
    expectRefusalWritesNothing(root, p, "PROPOSAL_SITE_MISMATCH", "output_mode");
  });

  test("PROPOSAL_PERSONA_MISMATCH leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    for (const mutate of [
      (site: ProposalSite): ProposalSite => ({ ...site, persona_id: "wrong-persona" }),
      (site: ProposalSite): ProposalSite => ({ ...site, persona_schema_version: "9.9.9" })
    ] as const) {
      writeProposal(root, mutateSite(validProposal(root), "site-1", mutate));
      expectRefusalWritesNothing(root, p, "PROPOSAL_PERSONA_MISMATCH", "site-1");
    }
  });

  test("PROPOSAL_PAGE_UNKNOWN leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      refresh_without_rewrite: [{ idea_id: "r-1", page_id: "no-such-page", angle: "x", rationale: "x" }]
    })));
    expectRefusalWritesNothing(root, p, "PROPOSAL_PAGE_UNKNOWN", "no-such-page");
  });

  test("SELF_TARGET_INTERNAL_LINK leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      internal_links: [{ idea_id: "self-1", source_page_id: "home", target_page_id: "home", anchor_text_options: ["x"], topical_authority_rationale: "x" }]
    })));
    expectRefusalWritesNothing(root, p, "SELF_TARGET_INTERNAL_LINK", "home");
  });

  test("BANNED_DOMAIN_TARGET, SATELLITE_SIBLING_TARGET and UNKNOWN_CANDIDATE leave both files unchanged", () => {
    const { root, p } = seededFixture();
    const cases: readonly { url: string; code: string }[] = [
      { url: "https://banned.example/x", code: "BANNED_DOMAIN_TARGET" },
      { url: "https://site-2.example/x", code: "SATELLITE_SIBLING_TARGET" },
      { url: "https://not-a-citation.example/x", code: "UNKNOWN_CANDIDATE" }
    ];
    for (const { url, code } of cases) {
      writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
        ...site,
        outbound_authority_links: site.outbound_authority_links.map((idea) => ({ ...idea, target_url: url }))
      })));
      expectRefusalWritesNothing(root, p, code, "");
    }
  });

  test("SELF_REPLACEMENT_DILUTOR leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      dilutor_refreshes: [{
        idea_id: "self-2",
        replace_url: "https://weather.gov/example",
        candidates: [{ url: "https://weather.gov/example", title: "x", source_url: "https://x.example", rationale: "x" }],
        rationale: "x"
      }]
    })));
    expectRefusalWritesNothing(root, p, "SELF_REPLACEMENT_DILUTOR", "");
  });

  test("RECENCY_VIOLATION after a closed cycle leaves both files unchanged", () => {
    const root = buildFixture();
    const p = pathsFor(root);
    writeProposal(root, validProposal(root));
    expect(runEngine(root, ["--apply"]).exitCode).toBe(0);
    const ledger = readJson<LedgerDoc & Record<string, unknown>>(p.ledgerPath);
    for (const site of ledger.update_cycles![0].sites) site.state = "deployed";
    writeJson(p.ledgerPath, ledger);
    writeProposal(root, { ...validProposal(root), generated_at: "2026-05-25T00:00:00.000Z" });
    const before = hashBoth(p);
    const env = { ...envFor(root), DRIP_CADENCE_FIXTURE_NOW: "2026-05-25T00:00:00.000Z" };
    const run = spawnSync(["bun", ENGINE, "--network-id", NETWORK_ID, "--apply"], { cwd: REPO, env, stdout: "pipe", stderr: "pipe" });
    const output = `${run.stdout.toString()}\n${run.stderr.toString()}`;
    expect(run.exitCode, output).not.toBe(0);
    expect(output).toContain("RECENCY_VIOLATION");
    expect(hashBoth(p)).toEqual(before);
  });

  test("CAP_OVERFLOW leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    const config = readJson<NetworkConfig>(p.configPath);
    const bounded: NetworkConfig & { readonly dilutor_count_range: { readonly min: number; readonly max: number } } = {
      ...config,
      dilutor_count_range: { min: 2, max: 2 }
    };
    writeJson(p.configPath, bounded);
    const ledger = readJson<LedgerDoc>(p.ledgerPath);
    writeJson(p.ledgerPath, { ...ledger, config_hash: sha256(stableJsonForHash(bounded as never)) });
    writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      new_articles: site.new_articles.map((idea) => ({
        ...idea,
        dilutor_fit: [{ url: "https://weather.gov/example", title: "x", source_url: "https://x.example", rationale: "x" }]
      }))
    })));
    expectRefusalWritesNothing(root, p, "CAP_OVERFLOW", "dilutor_fit");
    const overflowLinks = Array.from({ length: 31 }, (_, index) => ({
      idea_id: `site-1-internal-${index}`,
      source_page_id: "home",
      target_page_id: "repair",
      anchor_text_options: ["repair"],
      topical_authority_rationale: "x"
    }));
    writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      internal_links: overflowLinks
    })));
    expectRefusalWritesNothing(root, p, "CAP_OVERFLOW", "internal_links");
  });

  test("TITLE_COLLISION leaves both files unchanged", () => {
    const { root, p } = seededFixture();
    writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      new_articles: [...site.new_articles, {
        idea_id: "site-1-new-2",
        subject: "Duplicate",
        title: "site-1 seasonal planning guide",
        slug: "site-1-different-slug",
        page_kind: "article",
        group: "hvac maintenance",
        topic_tags: ["hvac"],
        rationale: "Duplicate title.",
        dilutor_fit: FIT_URLS.map((url) => ({ url, title: "fit", source_url: "https://research.example/fit", rationale: "x" }))
      }]
    })));
    expectRefusalWritesNothing(root, p, "TITLE_COLLISION", "site-1-new-2");
  });
});

// dilutor site cap (criteria 1-4): a URL carries at most 3 sites across the
// network. Carriers seed from every ledger site's saved 04-content/dilutors.json;
// each proposal fit URL and refresh candidate reserves its site before the next
// site is validated. Files are authored here because the regenerated fixture
// ships no dilutors.json.
const CONTEXT = join(REPO, ".claude", "skills", "write-satellite-publish-cadence", "scripts", "proposal-context.ts");
const runContext = (fixtureRoot: string): Record<string, unknown> => {
  const result = spawnSync(["bun", CONTEXT, "--network-id", NETWORK_ID], {
    cwd: REPO,
    env: envFor(fixtureRoot),
    stdout: "pipe",
    stderr: "pipe"
  });
  if (result.exitCode !== 0) throw new Error(`proposal-context failed\n${result.stdout.toString()}\n${result.stderr.toString()}`);
  return JSON.parse(result.stdout.toString()) as Record<string, unknown>;
};

const writeDilutorsFile = (fixtureRoot: string, siteId: string, urls: readonly string[]): void => {
  const p = pathsFor(fixtureRoot);
  writeJson(join(p.siteRoot(siteId), "04-content", "dilutors.json"), {
    schema_version: "0.1.0",
    site_id: siteId,
    mode: "production",
    generated_at: "2026-05-01T00:00:00.000Z",
    dilutor_count_range: { min: 1, max: 10 },
    pages: [{ slug: "carried", dilutors: urls.map((url) => ({ url, title: `Carried ${url}`, source: "fresh", verified_at: "2026-05-01T00:00:00.000Z" })) }]
  });
};

const sourcedUrl = (url: string): Record<string, unknown> => ({ url, title: `Candidate ${url}`, source_url: `https://research.example/${encodeURIComponent(url)}`, rationale: "Recorded candidate." });

const AT_CAP_URL = "https://energy.gov/other";
const TWO_CARRIER_URL = "https://energy.gov/example";

const contextSite = (context: Record<string, unknown>, siteId: string): Record<string, unknown> => {
  const sites = context.sites as Record<string, unknown>[];
  const site = sites.find((entry) => entry.site_id === siteId);
  if (site === undefined) throw new Error(`context missing site ${siteId}`);
  return site;
};

describe("dilutor site cap (criteria 1-4)", () => {
  test("criterion 1: carried URLs can be reused across new articles and refresh ideas on one site", () => {
    const root: string = buildFixture();
    writeDilutorsFile(root, "site-1", [...FIT_URLS, "https://old-dilutor.example/resource", "https://old-dilutor.example/second"]);
    const proposal: Proposal = mutateSite(validProposal(root), "site-1", (site: ProposalSite): ProposalSite => ({
      ...site,
      new_articles: [...site.new_articles, {
        ...site.new_articles[0],
        idea_id: "site-1-new-2",
        title: "site-1 second seasonal planning guide",
        slug: "site-1-second-seasonal-planning-guide"
      }],
      dilutor_refreshes: [...site.dilutor_refreshes, {
        ...site.dilutor_refreshes[0],
        idea_id: "site-1-dilutor-2",
        replace_url: "https://old-dilutor.example/second"
      }]
    }));
    writeProposal(root, proposal);
    const apply: ReturnType<typeof runEngine> = runEngine(root, ["--apply"]);
    expect(apply.exitCode, apply.output).toBe(0);
  });

  test("criterion 1: a fourth site's dilutor_fit is refused DILUTOR_SITE_CAP naming site, idea and URL; the ledger is unchanged", () => {
    const root = buildFixture();
    const p = pathsFor(root);
    for (const carrier of ["site-3", "site-4", "site-5"]) writeDilutorsFile(root, carrier, [AT_CAP_URL]);
    writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      new_articles: site.new_articles.map((idea) => ({
        ...idea,
        dilutor_fit: [...FIT_URLS.map((url) => sourcedUrl(url)), sourcedUrl(AT_CAP_URL)]
      }))
    })));
    const before = hashFile(p.ledgerPath);
    const run = runEngine(root, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain("DILUTOR_SITE_CAP");
    expect(run.output).toContain("site-1");
    expect(run.output).toContain("site-1-new-1");
    expect(run.output).toContain(AT_CAP_URL);
    expect(hashFile(p.ledgerPath)).toBe(before);
  });

  test("criterion 1: a site reuses a URL it already carries even when three other sites carry it", () => {
    const root = buildFixture();
    for (const carrier of ["site-3", "site-4", "site-5"]) writeDilutorsFile(root, carrier, [AT_CAP_URL]);
    writeDilutorsFile(root, "site-1", [AT_CAP_URL]);
    writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      new_articles: site.new_articles.map((idea) => ({
        ...idea,
        dilutor_fit: [...FIT_URLS.map((url) => sourcedUrl(url)), sourcedUrl(AT_CAP_URL)]
      }))
    })));
    const apply = runEngine(root, ["--apply"]);
    expect(apply.exitCode, apply.output).toBe(0);
  });

  test("criterion 2: a dilutor_refresh candidate that would be a fourth site's admission is refused", () => {
    const root = buildFixture();
    const p = pathsFor(root);
    for (const carrier of ["site-3", "site-4", "site-5"]) writeDilutorsFile(root, carrier, [AT_CAP_URL]);
    writeProposal(root, mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      dilutor_refreshes: site.dilutor_refreshes.map((idea) => ({ ...idea, candidates: [sourcedUrl(AT_CAP_URL)] }))
    })));
    const before = hashFile(p.ledgerPath);
    const run = runEngine(root, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain("DILUTOR_SITE_CAP");
    expect(run.output).toContain("site-1");
    expect(run.output).toContain("site-1-dilutor-1");
    expect(run.output).toContain(AT_CAP_URL);
    expect(hashFile(p.ledgerPath)).toBe(before);
  });

  test("criterion 2: with one admission slot left, the site later in run order is refused", () => {
    const root = buildFixture();
    const p = pathsFor(root);
    for (const carrier of ["site-3", "site-4"]) writeDilutorsFile(root, carrier, [TWO_CARRIER_URL]);
    const proposal = mutateSite(validProposal(root), "site-1", (site) => ({
      ...site,
      dilutor_refreshes: site.dilutor_refreshes.map((idea) => ({ ...idea, candidates: [sourcedUrl(TWO_CARRIER_URL)] }))
    }));
    writeProposal(root, mutateSite(proposal, "site-2", (site) => ({
      ...site,
      dilutor_refreshes: site.dilutor_refreshes.map((idea) => ({ ...idea, candidates: [sourcedUrl(TWO_CARRIER_URL)] }))
    })));
    const before = hashFile(p.ledgerPath);
    const run = runEngine(root, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain("DILUTOR_SITE_CAP");
    expect(run.output).toContain("site-2");
    expect(run.output).toContain(TWO_CARRIER_URL);
    expect(hashFile(p.ledgerPath)).toBe(before);
  });

  test("criterion 3: the producer context lists carried URLs, non-keeper over-cap targets and remaining admissions", () => {
    const root = buildFixture();
    const OVER_CAP_URL = "https://over-cap.example/retired";
    for (const carrier of ["site-1", "site-2", "site-4", "site-5"]) writeDilutorsFile(root, carrier, [OVER_CAP_URL]);
    writeDilutorsFile(root, "site-4", [OVER_CAP_URL, TWO_CARRIER_URL]);
    const context = runContext(root);
    const site4 = contextSite(context, "site-4");
    expect(site4.dilutor_urls).toEqual([OVER_CAP_URL, TWO_CARRIER_URL]);
    // Keepers: deployed carriers (site-1, site-2) then config order (site-4),
    // so site-5 is the non-keeper carrier.
    expect(site4.over_cap_dilutor_targets).toEqual([]);
    const site5 = contextSite(context, "site-5");
    expect(site5.dilutor_urls).toEqual([OVER_CAP_URL]);
    expect(site5.over_cap_dilutor_targets).toEqual([OVER_CAP_URL]);
    const site1 = contextSite(context, "site-1");
    expect(site1.dilutor_urls).toEqual([OVER_CAP_URL]);
    expect(site1.over_cap_dilutor_targets).toEqual([]);
    const remaining = context.dilutor_url_remaining_admissions as Record<string, number>;
    expect(remaining[OVER_CAP_URL]).toBe(0);
    expect(remaining[TWO_CARRIER_URL]).toBe(2);
    expect(Object.keys(remaining)).not.toContain("https://weather.gov/example");
  });

  test("criterion 3: a proposal refreshing the site's own listed target with a candidate inside remaining admissions passes", () => {
    const root = buildFixture();
    const p = pathsFor(root);
    const OVER_CAP_URL = "https://over-cap.example/retired";
    // Keepers: deployed carriers (site-1, site-2) then ledger order (site-4),
    // so eligible full site-9 is the non-keeper carrier of OVER_CAP_URL.
    for (const carrier of ["site-1", "site-2", "site-4", "site-9"]) writeDilutorsFile(root, carrier, [OVER_CAP_URL]);
    writeDilutorsFile(root, "site-4", [OVER_CAP_URL, TWO_CARRIER_URL]);
    const context = runContext(root);
    expect(contextSite(context, "site-9").over_cap_dilutor_targets).toEqual([OVER_CAP_URL]);
    const proposal = mutateSite(validProposal(root), "site-9", (site) => ({
      ...site,
      dilutor_refreshes: [{
        idea_id: "site-9-dilutor-1",
        replace_url: OVER_CAP_URL,
        candidates: [sourcedUrl(TWO_CARRIER_URL)],
        rationale: "Retire the over-cap target."
      }]
    }));
    writeProposal(root, proposal);
    const apply = runEngine(root, ["--apply"]);
    expect(apply.exitCode, apply.output).toBe(0);
    const ledger = readJson<LedgerDoc & Record<string, unknown>>(p.ledgerPath);
    // A handed_off site commits its refresh to drip_history, not a cycle.
    const history = (ledger.drip_history ?? []) as { site_id: string; suggestions?: { dilutor_replace_urls?: string[] } }[];
    const site9 = history.find((item) => item.site_id === "site-9");
    expect(site9?.suggestions?.dilutor_replace_urls).toEqual([OVER_CAP_URL]);
  });

  test("criterion 4: producer instructions state the 3-site rule, free reuse and over-cap target preference", () => {
    const skillRoot = join(REPO, ".claude", "skills", "write-satellite-publish-cadence");
    const quickref = readFileSync(join(skillRoot, "kit", "quickref.md"), "utf8");
    const perSite = readFileSync(join(skillRoot, "subroutines", "phases", "per-site.md"), "utf8");
    expect(quickref).toContain("DILUTOR_SITE_CAP");
    expect(quickref).toContain("3 sites");
    expect(quickref).toContain("reuse");
    expect(quickref).toContain("over_cap_dilutor_targets");
    expect(quickref).toContain("dilutor_url_remaining_admissions");
    expect(perSite).toContain("3 sites");
    expect(perSite).toContain("over_cap_dilutor_targets");
  });
});
