#!/usr/bin/env bun

// Cadence engine proof over the committed drip fixture: the engine consumes one
// recorded proposal (the retired canned path is gone, so the fixture's ideas are
// authored here and bound to the regenerated config/ledger), then every dry,
// wet, --apply, refusal and crash-rerun case asserts on the ledger's
// update_cycles/drip_history and the audit log instead of bundle files.

import { createHash } from "crypto";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";
import { spawnSync } from "bun";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import { pageBodySha256 } from "../../write-satellite-content/scripts/content-weaver-contract";
import { closeCycleSite, type UpdateCycle } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import { updateNetworkLedger } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";

// The fixture is regenerated into a private os.tmpdir() root, never the committed copy.
const scratchRoot = mkdtempSync(join(tmpdir(), "drip-cadence-fixture-"));
process.on("exit", () => rmSync(scratchRoot, { recursive: true, force: true }));
const fixtureRoot = join(scratchRoot, "fixture");
// Canonical layout: the network control root sits under the fixture's .spec and
// the site artifact roots under the fixture root.
const networkId = "fixture-drip-2026-q2";
const root = join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", networkId);
const ledgerPath = join(root, "ledger.json");
const configPath = join(root, "satellite-network-config.json");
const proposalPath = join(root, "drip-proposal.json");
const logPath = join(root, "drip-cadence.log.jsonl");
const fixedNow = "2026-05-20T00:00:00.000Z";
const fixtureEnv = {
  ...process.env,
  CLAUDE_PROJECT_DIR: resolve(fixtureRoot),
  TAMDOMA_TEST_SPEC_ROOT: join(resolve(fixtureRoot), ".spec"),
  DRIP_CADENCE_FIXTURE_NOW: fixedNow
};
const siteRootFor = (siteId: string): string => join(fixtureRoot, "seo", "satellite-network", "fixture-drip-2026-q2", siteId);
type AuditLogEntry = {
  readonly run_id: string;
  readonly cycle_id: string | null;
  readonly titles_dropped_duplicate: number;
  readonly started_at: string;
  readonly finished_at: string;
  readonly runtime_ms: number;
  readonly trigger_reason: string;
  readonly proposal_sha256: string;
  readonly suggestions_emitted_per_class: Record<string, number>;
};
type ProposalSite = {
  readonly site_id: string;
  readonly output_mode: string;
  readonly new_articles: readonly unknown[];
  readonly refresh_without_rewrite: readonly unknown[];
  readonly internal_links: readonly unknown[];
  readonly outbound_authority_links: readonly unknown[];
  readonly dilutor_refreshes: readonly unknown[];
};
type ProposalDoc = Record<string, unknown> & { sites: Record<string, unknown>[] };

const run = (args: readonly string[], env: Record<string, string | undefined> = fixtureEnv): string => {
  const result = spawnSync(["bun", ...args], { stdout: "pipe", stderr: "pipe", env });
  if (result.exitCode !== 0) {
    throw new Error(`${args.join(" ")} failed\n${result.stdout.toString()}\n${result.stderr.toString()}`);
  }
  return result.stdout.toString();
};

const hashFile = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");
const hashOrNull = (path: string): string | null => (existsSync(path) ? hashFile(path) : null);
// Every refusal must leave the ledger, the recorded proposal and the audit log
// byte-identical: a refusal writes nothing.
const runExpectFailure = (args: readonly string[], expectedCode: string, unchangedPaths: readonly string[] = hashedRunPaths): string => {
  const before = new Map(unchangedPaths.map((path) => [path, hashOrNull(path)]));
  const result = spawnSync(["bun", ...args], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  if (result.exitCode === 0) {
    throw new Error(`${args.join(" ")} unexpectedly passed\n${result.stdout.toString()}`);
  }
  const output = `${result.stdout.toString()}\n${result.stderr.toString()}`;
  if (!output.includes(expectedCode)) {
    throw new Error(`${args.join(" ")} failed without ${expectedCode}\n${output}`);
  }
  for (const [path, hash] of before) {
    assert(hashOrNull(path) === hash, `${expectedCode} failure must not change ${path}`);
  }
  return output;
};

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const writeJson = (path: string, value: unknown): void => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
const assert: (condition: boolean, message: string) => asserts condition = (condition, message) => {
  if (!condition) throw new Error(message);
};
const engineArgs = (args: readonly string[] = []): readonly string[] =>
  [".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, ...args];
const runEngine = (args: readonly string[] = []): string => run(engineArgs(args));
const readAuditLog = (): readonly AuditLogEntry[] =>
  readFileSync(logPath, "utf8").trim().split(/\r?\n/).map((line) => JSON.parse(line) as AuditLogEntry);

// --- the recorded proposal the engine consumes ------------------------------

const sourced = (url: string, title: string, sourceUrl: string, rationale: string) => ({ url, title, source_url: sourceUrl, rationale });
// One full site carries one idea per class: the swap candidates and the
// appended fit are distinct citation URLs, so a duplicate-entry refusal cannot
// mask a membership one.
const fullSite = (siteId: string): Record<string, unknown> => ({
  site_id: siteId,
  output_mode: "full",
  persona_id: `${siteId}-persona`,
  persona_schema_version: "1.0.0",
  new_articles: [
    {
      idea_id: `${siteId}-new-1`,
      subject: "Seasonal maintenance planning",
      title: `Fixture ${siteId} seasonal planning guide`,
      slug: `${siteId}-seasonal-planning-guide`,
      page_kind: "article",
      group: "hvac maintenance",
      topic_tags: ["hvac", "maintenance"],
      rationale: "Extends the fixture persona with a seasonal planning topic.",
      dilutor_fit: [sourced("https://weather.gov/example", "Weather guidance", "https://research.example/weather", "Seasonal weather reference for the planning topic.")]
    }
  ],
  refresh_without_rewrite: [
    { idea_id: `${siteId}-refresh-1`, page_id: "maintenance", angle: "Add a current seasonal maintenance note.", rationale: "Keeps the page useful without changing its core structure." }
  ],
  internal_links: [
    { idea_id: `${siteId}-internal-1`, source_page_id: "home", target_page_id: "repair", anchor_text_options: ["repair guidance"], topical_authority_rationale: "Connects related pages inside the same site." }
  ],
  outbound_authority_links: [
    { idea_id: `${siteId}-authority-1`, source_page_id: "home", target_url: "https://energy.gov/example", anchor_text_options: ["home energy guidance"], authority_rationale: "Uses a curated external authority source.", source_url: "https://energy.gov/example" }
  ],
  dilutor_refreshes: [
    {
      idea_id: `${siteId}-dilutor-1`,
      replace_url: "https://old-dilutor.example/resource",
      candidates: [
        sourced("https://epa.gov/example", "Indoor air quality", "https://research.example/epa", "Suitable neutral citation."),
        sourced("https://energy.gov/other", "Energy savings", "https://research.example/energy-savings", "Suitable neutral citation.")
      ],
      rationale: "Refreshes an older neutral citation with curated alternatives."
    }
  ]
});
const emptySite = (siteId: string, marker: Record<string, string>): Record<string, unknown> => ({
  site_id: siteId,
  output_mode: "typed_empty",
  persona_id: `${siteId}-persona`,
  persona_schema_version: "1.0.0",
  ...marker,
  new_articles: [],
  refresh_without_rewrite: [],
  internal_links: [],
  outbound_authority_links: [],
  dilutor_refreshes: []
});

const configHash = (): string => sha256(stableJsonForHash(readJson<Record<string, unknown>>(configPath) as never));
const ledgerUpdatedAt = (): string => readJson<{ readonly updated_at: string }>(ledgerPath).updated_at;
// D3 binding: the proposal is authored after any config/ledger edit, never before.
const inputBinding = (): Record<string, string> => ({ config_hash: configHash(), ledger_updated_at: ledgerUpdatedAt() });
const readProposal = (): ProposalDoc => readJson<ProposalDoc>(proposalPath);
const writeProposal = (doc: ProposalDoc | Record<string, unknown>): void => writeJson(proposalPath, { ...doc, input_binding: inputBinding() });
const mutateSite = (siteId: string, patch: (site: Record<string, unknown>) => Record<string, unknown>): void => {
  const doc = readProposal();
  writeProposal({ ...doc, sites: doc.sites.map((site) => (site.site_id === siteId ? patch(site) : site)) });
};
const recordedProposal = (): Record<string, unknown> & { sites: Record<string, unknown>[] } => ({
  _schema_version: "1.0.0",
  network_id: networkId,
  generated_at: fixedNow,
  producer: { skill: "write-satellite-publish-cadence", skill_version: "0.1.0", model_used: "recorded-proposal-fixture" },
  input_binding: inputBinding(),
  sites: [
    fullSite("site-1"),
    fullSite("site-2"),
    emptySite("site-3", { paused_reason: "live/paused" }),
    emptySite("site-5", { halt_evidence: "halted/active" }),
    fullSite("site-9")
  ]
});
// A config edit invalidates the recorded proposal binding, which the engine
// checks on every run; the ledger's recorded config_hash is the frozen
// build-time value and is rewritten here only so the fixture ledger mirrors a
// ledger written at plan time for that config.
const patchConfig = (patch: (config: Record<string, unknown>) => Record<string, unknown>): void => {
  const next = patch(readJson<Record<string, unknown>>(configPath));
  writeJson(configPath, next);
  writeJson(ledgerPath, { ...readJson<Record<string, unknown>>(ledgerPath), config_hash: configHash() });
  writeProposal(readProposal());
};
const regenerate = (): void => {
  run([".claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts", fixtureRoot]);
  writeProposal(recordedProposal());
};
const hashedRunPaths = [ledgerPath, proposalPath, logPath];
const runConcurrentWet = async (): Promise<void> => {
  const first = Bun.spawn(["bun", ...engineArgs()], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  const second = Bun.spawn(["bun", ...engineArgs()], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  const exitCodes = await Promise.all([first.exited, second.exited]);
  if (exitCodes.some((exitCode) => exitCode !== 0)) {
    throw new Error(`concurrent wet run failed: ${exitCodes.join(",")}`);
  }
};

regenerate();
run([".claude/skills/write-satellite-publish-cadence/scripts/validate-schemas.ts", fixtureRoot]);
assert(!existsSync(logPath), "fixture starts with no audit log");

// D1: the dry run projects the recorded proposal without writing anything.
const dryRunSites = (JSON.parse(runEngine(["--dry-run"])) as { readonly sites: readonly ProposalSite[] }).sites;
assert(dryRunSites.length === 5, "dry run should project the five processed sites");
assert(!existsSync(logPath), "dry-run must not append audit log");
assert(dryRunSites.find((site) => site.site_id === "site-3")?.new_articles.length === 0, "paused site projects typed_empty");

// A wet run without --apply never mutates the ledger (D7) and only logs.
const beforeWetLedger = hashFile(ledgerPath);
const wetOutput = runEngine();
assert(hashFile(ledgerPath) === beforeWetLedger, "wet run without --apply must not mutate ledger");
assert(wetOutput.includes("sites_processed=5"), "site-1, site-2, site-9 full plus site-3, site-5 typed-empty must process");
assert(wetOutput.includes("sites_skipped=4"), "only skipped-state sites sit out a fresh run");
assert(wetOutput.includes("cycle_id=null"), "non-apply run must report no cycle");
const firstWetLog = readAuditLog()[0];
assert(firstWetLog.trigger_reason === "scheduled_quarterly", "fresh fixture run should be scheduled_quarterly");
assert(firstWetLog.cycle_id === null, "non-apply run must not record a cycle");
assert(firstWetLog.titles_dropped_duplicate === 0, "duplicate titles are refused, never silently dropped");
assert(firstWetLog.proposal_sha256 === hashFile(proposalPath), "run log must hash the proposal it consumed");
assert(!("prompt_template_version" in firstWetLog), "prompt-template provenance is retired");
assert(!("last_curated_at" in firstWetLog), "curation timestamps are retired");
assert(firstWetLog.finished_at >= firstWetLog.started_at, "finished_at must not precede started_at");
assert(firstWetLog.finished_at !== firstWetLog.started_at, "full wet run must record a distinct finished_at");
assert(firstWetLog.runtime_ms > 0, "full wet run must record positive runtime_ms");
for (const [hvacClass, count] of Object.entries({ new_articles: 3, refresh_without_rewrite: 3, internal_links: 3, outbound_authority_links: 3, dilutor_refreshes: 3 })) {
  assert(firstWetLog.suggestions_emitted_per_class[hvacClass] === count, `log must count ${count} ${hvacClass} from the three full sites`);
}

// A-F1: a corrupt sitemap on skipped site-7 is tolerated: the run exits 0 and
// the site contributes no titles or slugs to the collision sets.
const site7SitemapPath = join(siteRootFor("site-7"), "03-ia", "sitemap.json");
const site7SitemapBefore = readFileSync(site7SitemapPath, "utf8");
writeFileSync(site7SitemapPath, "not-json{{{\n");
const corruptSitemapOutput = runEngine();
assert(corruptSitemapOutput.includes("sites_processed=5") && corruptSitemapOutput.includes("sites_skipped=4"), "corrupt skipped-site sitemap must not change processed or skipped counts");
assert(readAuditLog().at(-1)?.proposal_sha256 === hashFile(proposalPath), "corrupt skipped-site sitemap must not disturb the run log");
regenerate();
assert(readJson<{ readonly site_id: string }>(site7SitemapPath).site_id === "site-7", "regenerate must restore the site-7 sitemap");

// T2: a recorded new-article title equal to a sitemap display title is refused
// TITLE_COLLISION instead of being dropped.
regenerate();
mutateSite("site-1", (site) => ({
  ...site,
  new_articles: (site.new_articles as Record<string, unknown>[]).map((idea) => ({ ...idea, title: "Fixture site-1 home" }))
}));
const titleCollisionOutput = runExpectFailure(engineArgs(), "TITLE_COLLISION");
assert(titleCollisionOutput.includes("site-1-new-1"), "TITLE_COLLISION must name the idea");

// T2b: a recorded slug equal to a sitemap slug collides on the slug arm alone,
// with a fresh title.
regenerate();
mutateSite("site-1", (site) => ({
  ...site,
  new_articles: (site.new_articles as Record<string, unknown>[]).map((idea) => ({ ...idea, slug: "hvac-hub" }))
}));
runExpectFailure(engineArgs(), "TITLE_COLLISION");

// Membership, domain and page-identity refusals (D5 order).
regenerate();
mutateSite("site-1", (site) => ({
  ...site,
  outbound_authority_links: [{ idea_id: "fixture-authority-sibling", source_page_id: "home", target_url: "https://site-2.example/resource", anchor_text_options: ["sibling target"], authority_rationale: "Fixture violation.", source_url: "https://site-2.example/resource" }]
}));
runExpectFailure(engineArgs(), "SATELLITE_SIBLING_TARGET");

regenerate();
mutateSite("site-1", (site) => ({
  ...site,
  outbound_authority_links: [{ idea_id: "fixture-authority-banned", source_page_id: "home", target_url: "https://banned.example/resource", anchor_text_options: ["banned target"], authority_rationale: "Fixture violation.", source_url: "https://banned.example/resource" }]
}));
runExpectFailure(engineArgs(), "BANNED_DOMAIN_TARGET");

regenerate();
mutateSite("site-1", (site) => ({
  ...site,
  outbound_authority_links: [{ idea_id: "fixture-authority-unsourced", source_page_id: "home", target_url: "https://energy.gov/example", anchor_text_options: ["energy guidance"], authority_rationale: "Every emitted URL carries its source." }]
}));
runExpectFailure(engineArgs(), "PROPOSAL_INVALID");

regenerate();
mutateSite("site-1", (site) => ({
  ...site,
  internal_links: [{ idea_id: "fixture-self-target", source_page_id: "home", target_page_id: "home", anchor_text_options: ["self target"], topical_authority_rationale: "Fixture violation." }]
}));
runExpectFailure(engineArgs(), "SELF_TARGET_INTERNAL_LINK");

regenerate();
mutateSite("site-1", (site) => ({
  ...site,
  dilutor_refreshes: [{
    idea_id: "fixture-dilutor-self",
    replace_url: "https://epa.gov/example",
    candidates: [sourced("https://epa.gov/example", "Self replacement", "https://research.example/epa", "Fixture violation.")],
    rationale: "Fixture violation."
  }]
}));
runExpectFailure(engineArgs(), "SELF_REPLACEMENT_DILUTOR");

regenerate();
mutateSite("site-1", (site) => ({
  ...site,
  refresh_without_rewrite: [{ idea_id: "fixture-refresh-unknown", page_id: "no-such-page", angle: "Fixture", rationale: "Fixture violation." }]
}));
runExpectFailure(engineArgs(), "PROPOSAL_PAGE_UNKNOWN");

// Cap overflow: the config's internal-link ceiling drops to zero.
regenerate();
patchConfig((config) => ({ ...config, drip_cadence: { ...config.drip_cadence as Record<string, unknown>, internal_link_count_per_quarter: [0, 0] } }));
runExpectFailure(engineArgs(), "CAP_OVERFLOW");

// update-cycle-seed criterion 2: on a cycled ledger the engine never compares
// ledger.config_hash to the live config. A drip_cadence edit leaves the
// recorded hash stale; a proposal bound before the edit refuses
// PROPOSAL_BINDING_MISMATCH, the edited cap drives CAP_OVERFLOW, and --apply
// commits the cycle under the byte-identical recorded hash.
regenerate();
const recordedHashBefore = readJson<{ readonly config_hash: string }>(ledgerPath).config_hash;
writeJson(configPath, {
  ...readJson<Record<string, unknown>>(configPath),
  drip_cadence: {
    ...(readJson<{ drip_cadence: Record<string, unknown> }>(configPath).drip_cadence),
    internal_link_count_per_quarter: [0, 0],
    refresh_cap_per_page_days: 7
  }
});
runExpectFailure(engineArgs(), "PROPOSAL_BINDING_MISMATCH");
writeProposal(readProposal());
runExpectFailure(engineArgs(), "CAP_OVERFLOW");
// The successful arm: the same stale-hash state with a cap the proposals fit
// commits the cycle under the edited cadence — two live full sites each
// emitting one internal_link under the [0,1] cap proves the edited value ran.
writeJson(configPath, {
  ...readJson<Record<string, unknown>>(configPath),
  drip_cadence: {
    ...(readJson<{ drip_cadence: Record<string, unknown> }>(configPath).drip_cadence),
    internal_link_count_per_quarter: [0, 1]
  }
});
writeProposal(readProposal());
runEngine(["--apply", "--force"]);
const seedApplyLog = readAuditLog().at(-1);
assert(seedApplyLog !== undefined && seedApplyLog.cycle_id !== null, "the edited-cadence apply must commit a cycle");
assert(seedApplyLog.suggestions_emitted_per_class.internal_links === 3, "the three full sites each emit one internal_link under the edited cap");
const seedLedger = readJson<{ readonly update_cycles: readonly UpdateCycle[]; readonly config_hash: string }>(ledgerPath);
assert(seedLedger.update_cycles.length === 1, "the apply must commit exactly one update cycle");
assert(seedLedger.config_hash === recordedHashBefore, "ledger.config_hash must stay byte-identical");

// MISSING_INPUT by name: proposal, ledger, persona, manifest, ban policy.
regenerate();
unlinkSync(proposalPath);
const missingProposalOutput = runExpectFailure(engineArgs(), "MISSING_INPUT", [logPath]);
assert(missingProposalOutput.includes("drip-proposal.json"), "MISSING_INPUT must name the proposal file");
regenerate();
unlinkSync(ledgerPath);
runExpectFailure(engineArgs(), "MISSING_INPUT", [proposalPath, logPath]);
regenerate();
const site1PersonaPath = join(siteRootFor("site-1"), "01-persona/persona.json");
unlinkSync(site1PersonaPath);
runExpectFailure(engineArgs(), "MISSING_INPUT");
regenerate();
unlinkSync(join(siteRootFor("site-1"), "04-content", "weave-manifest.json"));
const missingManifestOutput = runExpectFailure(engineArgs(), "MISSING_INPUT");
assert(missingManifestOutput.includes("weave-manifest.json"), "MISSING_INPUT must name the manifest file");
regenerate();
patchConfig((config) => {
  const { banned_outbound_domains: _droppedBanPolicy, ...cadence } = config.drip_cadence as Record<string, unknown>;
  return { ...config, drip_cadence: cadence };
});
const missingBanPolicyOutput = runExpectFailure(engineArgs(), "MISSING_INPUT");
assert(missingBanPolicyOutput.includes("banned_outbound_domains"), "MISSING_INPUT must name the ban-policy config key");

// --apply commits the cycle: live full sites join it and take the drip stamp,
// the handed-off site lands in drip_history instead.
regenerate();
const beforeApplyLedger = hashFile(ledgerPath);
const applyOutput = runEngine(["--apply", "--force"]);
assert(hashFile(ledgerPath) !== beforeApplyLedger, "--apply must mutate ledger");
assert(readFileSync(ledgerPath, "utf8").includes("\"drip_last_run_ts\": \"20"), "ledger timestamp patch missing");
assert(applyOutput.includes("ledger_patches=2"), "only the two live full sites take the drip stamp");
assert(!applyOutput.includes("cycle_id=null"), "0.4.0 --apply must commit a cycle");
const appliedLog = readAuditLog().at(-1);
assert(appliedLog !== undefined && appliedLog.cycle_id !== null && appliedLog.cycle_id === appliedLog.run_id, "committed run must log cycle_id equal to run_id");
const appliedLedger = readJson<{ readonly update_cycles: readonly UpdateCycle[]; readonly drip_history: readonly { readonly site_id: string; readonly artifact_path: string; readonly suggested_at?: string }[] | null }>(ledgerPath);
assert(appliedLedger.update_cycles.length === 1 && appliedLedger.update_cycles[0].cycle_id === appliedLog.cycle_id, "--apply must append one ledger cycle");
assert(JSON.stringify(appliedLedger.update_cycles[0].sites.map((site) => site.site_id).sort()) === JSON.stringify(["site-1", "site-2"]), "cycle members must be the live full sites with ideas");
const site9History = (appliedLedger.drip_history ?? []).find((entry) => entry.site_id === "site-9");
assert(site9History !== undefined && site9History.suggested_at === fixedNow, "handed-off site must record its suggestions in drip_history");
assert(site9History.artifact_path.endsWith("drip-proposal.json"), "drip_history must point at the proposal artifact");
const site9Ledger = readJson<{ readonly sites: readonly { readonly site_id: string; readonly drip_state: string; readonly drip_last_run_ts: string | null }[] }>(ledgerPath).sites.find((site) => site.site_id === "site-9");
assert(site9Ledger !== undefined && site9Ledger.drip_state === "pending" && site9Ledger.drip_last_run_ts === null, "handed-off site must not take the drip stamp");
const proposalSites = readJson<{ readonly sites: readonly ProposalSite[] }>(proposalPath).sites;
for (const member of appliedLedger.update_cycles[0].sites) {
  const entry = proposalSites.find((site) => site.site_id === member.site_id);
  assert(entry !== undefined && member.suggestions_sha256 === sha256(stableJsonForHash(entry as never)), "each cycle entry must bind its recorded proposal site entry");
}

// D7: recency is the committed cycle, so the same proposal inside the windows
// is refused — after the cycle closes, and even re-bound to the new ledger.
for (const site of appliedLedger.update_cycles[0].sites) {
  await updateNetworkLedger(ledgerPath, (current) => closeCycleSite(current, appliedLedger.update_cycles[0].cycle_id, site.site_id, "deployed"));
}
writeProposal(readProposal());
const recencyOutput = runExpectFailure(engineArgs(["--apply"]), "RECENCY_VIOLATION");
assert(recencyOutput.includes("maintenance"), "RECENCY_VIOLATION must name the recent refresh page");

// The trigger label: a persona edit between two wet runs (neither advances
// recency) reports persona_content_changed.
regenerate();
runEngine();
const site1Persona = readJson<{ readonly _schema_version: string; readonly persona_id: string; readonly business_name: string; readonly voice: string }>(site1PersonaPath);
writeJson(site1PersonaPath, { ...site1Persona, voice: "changed practical local service guidance" });
const personaChangedOutput = runEngine();
assert(personaChangedOutput.includes("trigger_reason=persona_content_changed"), "persona hash change must trigger a fresh run");

// Two concurrent wet runs both log and neither writes a cycle.
regenerate();
await runConcurrentWet();
assert(readFileSync(logPath, "utf8").trim().split(/\r?\n/).length === 2, "concurrent wet runs should append two audit log entries");
assert(readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles.length === 0, "wet runs must not open a cycle");

// T3: --apply with an open cycle refuses UPDATE_CYCLE_OPEN naming the cycle;
// proposal, log and ledger bytes stay unchanged.
regenerate();
runEngine(["--apply"]);
const openCycleIdValue = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles[0].cycle_id;
const openCycleOutput = runExpectFailure(engineArgs(["--apply"]), "UPDATE_CYCLE_OPEN");
assert(openCycleOutput.includes(openCycleIdValue), "UPDATE_CYCLE_OPEN must name the open cycle");

// T4a: deleting a deployed snapshot halts UPDATE_BASELINE_MISSING naming the site.
regenerate();
rmSync(join(root, "deployed", "site-1"), { recursive: true, force: true });
const missingBaselineOutput = runExpectFailure(engineArgs(["--apply"]), "UPDATE_BASELINE_MISSING");
assert(missingBaselineOutput.includes("site-1"), "UPDATE_BASELINE_MISSING must name the site");

// T4b: an edited dist file halts UPDATE_BASELINE_MISMATCH naming the site.
regenerate();
appendFileSync(join(siteRootFor("site-2"), "07-build", "dist", "index.html"), "tampered\n");
const mismatchBaselineOutput = runExpectFailure(engineArgs(["--apply"]), "UPDATE_BASELINE_MISMATCH");
assert(mismatchBaselineOutput.includes("site-2"), "UPDATE_BASELINE_MISMATCH must name the site");

// T6: closing the cycle lets a second --apply open a new one; positional
// idea_ids recur under both cycle ids. The second run sits a quarter later so
// the closed cycle's recency windows no longer cover the same ideas.
regenerate();
runEngine(["--apply"]);
const firstCycle = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles[0];
for (const site of firstCycle.sites) {
  await updateNetworkLedger(ledgerPath, (current) => closeCycleSite(current, firstCycle.cycle_id, site.site_id, "deployed"));
}
writeProposal(readProposal());
const nextQuarterNow = "2026-12-06T00:00:00.000Z";
run(engineArgs(["--apply", "--force"]), { ...fixtureEnv, DRIP_CADENCE_FIXTURE_NOW: nextQuarterNow });
const twoCycles = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles;
assert(twoCycles.length === 2 && twoCycles[0].cycle_id !== twoCycles[1].cycle_id, "second --apply must open a new cycle after the first closes");
const firstSite1Ids = (twoCycles[0].sites.find((site) => site.site_id === "site-1")?.ideas ?? []).map((entry) => entry.idea.idea_id);
const secondSite1Ids = (twoCycles[1].sites.find((site) => site.site_id === "site-1")?.ideas ?? []).map((entry) => entry.idea.idea_id);
assert(firstSite1Ids.length > 0 && JSON.stringify(firstSite1Ids) === JSON.stringify(secondSite1Ids), "positional idea_ids must recur under two cycle ids");

// T7: a frozen 0.3.0 ledger refuses --apply with DRIP_APPLY_FROZEN_LEDGER
// before any write; the dry-run read path is unchanged and exits 0.
regenerate();
const { update_cycles: _droppedCycles, ...frozen030 } = readJson<Record<string, unknown>>(ledgerPath);
writeJson(ledgerPath, { ...frozen030, _schema_version: "0.3.0" });
const frozenApplyOutput = runExpectFailure(engineArgs(["--apply", "--force"]), "DRIP_APPLY_FROZEN_LEDGER");
assert(frozenApplyOutput.includes("0.3.0"), "DRIP_APPLY_FROZEN_LEDGER must name the ledger version");
const frozenAfter = readJson<{ readonly _schema_version: string } & Record<string, unknown>>(ledgerPath);
assert(frozenAfter._schema_version === "0.3.0" && !("update_cycles" in frozenAfter), "refused --apply must leave the 0.3.0 ledger untouched");
const frozenDryRunSites = (JSON.parse(runEngine(["--dry-run", "--force"])) as { readonly sites: readonly ProposalSite[] }).sites;
assert(frozenDryRunSites.some((site) => site.site_id === "site-1" && site.output_mode === "full"), "0.3.0 --dry-run must still project full sites");

// T9: an edited page body lands in the cycle's source_body_sha256, distinct
// from the stale hash still recorded in the weave manifest.
regenerate();
const maintenancePath = join(siteRootFor("site-1"), "04-content", "pages", "maintenance.md");
appendFileSync(maintenancePath, "Edited maintenance note.\n");
runEngine(["--apply"]);
const t9Site1 = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles[0].sites.find((site) => site.site_id === "site-1");
assert(t9Site1 !== undefined, "cycle must hold site-1");
const maintenanceRefresh = t9Site1.ideas.find((entry) => entry.idea.kind === "refresh" && entry.idea.slug === "maintenance");
assert(maintenanceRefresh !== undefined && maintenanceRefresh.idea.kind === "refresh", "cycle must hold the maintenance refresh idea");
const manifestMaintenanceHash = readJson<{ readonly pages: readonly { readonly slug: string; readonly generation: { readonly body_sha256: string } }[] }>(join(siteRootFor("site-1"), "04-content", "weave-manifest.json")).pages.find((page) => page.slug === "maintenance")?.generation.body_sha256;
assert(maintenanceRefresh.idea.source_body_sha256 === pageBodySha256(maintenancePath), "edited body must produce the cycle source_body_sha256");
assert(manifestMaintenanceHash !== maintenanceRefresh.idea.source_body_sha256, "source_body_sha256 must differ from the manifest hash");
regenerate();

const restoreBytes = (universe: readonly string[], snapshot: ReadonlyMap<string, string | null>): void => {
  for (const path of universe) {
    const bytes = snapshot.get(path);
    if (bytes === undefined || bytes === null) rmSync(path, { force: true });
    else writeFileSync(path, bytes);
  }
};
const snapshotBytes = (paths: readonly string[]): Map<string, string | null> =>
  new Map(paths.map((path) => [path, existsSync(path) ? readFileSync(path, "utf8") : null]));
const spawnEngine = (args: readonly string[]): { readonly exitCode: number; readonly output: string } => {
  const result = spawnSync(["bun", ...engineArgs(args)], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  return { exitCode: result.exitCode ?? 1, output: `${result.stdout.toString()}\n${result.stderr.toString()}` };
};

// T10a: commit-then-crash rerun. The apply commits cycle C and appends the log;
// restoring the pre-run surface bytes simulates a crash before the log write
// (D16). The rerun must refuse UPDATE_CYCLE_OPEN naming C with every byte
// unchanged and no second draft.
const t10aPre = snapshotBytes([logPath]);
assert(t10aPre.get(logPath) === null, "fresh fixture starts with no log");
runEngine(["--apply"]);
const t10aCycleId = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles[0].cycle_id;
assert(snapshotBytes([logPath]).get(logPath) !== null, "--apply must append the run log");
restoreBytes([logPath], t10aPre);
assert(!existsSync(logPath), "arranged crash state must drop the committed log line");
const t10aOutput = runExpectFailure(engineArgs(["--apply"]), "UPDATE_CYCLE_OPEN");
assert(t10aOutput.includes(t10aCycleId), "T10a refusal must name the committed cycle");

// T10b: the crash lands after a first wet run logged but before the apply's own
// log line; only the log is restored, same refused rerun.
regenerate();
runEngine();
const t10bLogPre = readFileSync(logPath, "utf8");
assert(t10bLogPre.trim().split(/\r?\n/).length === 1, "wet run leaves one pre-apply log line");
runEngine(["--apply"]);
const t10bCycleId = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles[0].cycle_id;
writeFileSync(logPath, t10bLogPre);
const t10bOutput = runExpectFailure(engineArgs(["--apply"]), "UPDATE_CYCLE_OPEN");
assert(t10bOutput.includes(t10bCycleId), "T10b refusal must name the committed cycle");

// T10c: in-lock recheck, unit proof plus a concurrent --apply pair. The unit
// call feeds applyCadenceCommit a ledger holding an open cycle and must throw
// UPDATE_CYCLE_OPEN with the file untouched. The pair must commit exactly one
// cycle: one success, one refusal, order-independent.
regenerate();
runEngine(["--apply"]);
const { applyCadenceCommit } = await import("../scripts/cycle-commit");
const openLedger = readJson<Parameters<typeof applyCadenceCommit>[0]>(ledgerPath);
const t10cOpen = openLedger.update_cycles?.[0] as UpdateCycle | undefined;
assert(t10cOpen !== undefined, "--apply must leave an open cycle");
const t10cLedgerHash = hashFile(ledgerPath);
let t10cError: string | null = null;
try {
  applyCadenceCommit(openLedger, t10cOpen, [], []);
} catch (error) {
  t10cError = error instanceof Error ? error.message : String(error);
}
assert(t10cError !== null && t10cError.includes("UPDATE_CYCLE_OPEN") && t10cError.includes(t10cOpen.cycle_id), "applyCadenceCommit must refuse UPDATE_CYCLE_OPEN on an open cycle");
assert(hashFile(ledgerPath) === t10cLedgerHash, "refused applyCadenceCommit must not touch the ledger");

regenerate();
const t10cFirst = Bun.spawn(["bun", ...engineArgs(["--apply"])], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
const t10cSecond = Bun.spawn(["bun", ...engineArgs(["--apply"])], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
const t10cCodes = await Promise.all([t10cFirst.exited, t10cSecond.exited]);
const t10cOutputs = await Promise.all([t10cFirst, t10cSecond].map(async (process) => `${await new Response(process.stdout).text()}\n${await new Response(process.stderr).text()}`));
const t10cSuccess = t10cCodes.map((code, index) => ({ code, output: t10cOutputs[index] })).filter((entry) => entry.code === 0);
const t10cRefusal = t10cCodes.map((code, index) => ({ code, output: t10cOutputs[index] })).filter((entry) => entry.code !== 0 && entry.output.includes("UPDATE_CYCLE_OPEN"));
assert(t10cSuccess.length === 1 && t10cRefusal.length === 1, `concurrent --apply pair must split one success one refusal: codes ${t10cCodes.join(",")}\n${t10cOutputs.join("\n")}`);
const t10cCycles = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles;
assert(t10cCycles.length === 1, "concurrent --apply pair must commit exactly one cycle");
assert(t10cSuccess[0].output.includes(`cycle_id=${t10cCycles[0].cycle_id}`), "winner stdout must report the committed cycle");
assert(t10cRefusal[0].output.includes(t10cCycles[0].cycle_id), "refusal must name the committed cycle whichever check caught it");
const t10cLog = readAuditLog();
assert(t10cLog.length === 1 && t10cLog[0].cycle_id === t10cCycles[0].cycle_id, "only the winner appends a committed-run log line");

// T11: receipt-then-crash enters v2 once. --apply opens cycle C; the rerun
// returns C as open-existing without touching the ledger, log or proposal; the
// sandboxed entry then writes the workspace state.md under v2 bound to this
// network, and the D17 parent-mirror skip declines a second entry.
const { TEST_SPEC_ROOT_ENV } = await import("../../../hooks/infrastructure/paths");
const t11NetworkId = readJson<{ readonly network_id: string }>(configPath).network_id;
const cadenceReceipt = (exitCode: number, output: string): { readonly status: string; readonly cycle_id: string | null; readonly sites: readonly string[] } => {
  const cycles = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles;
  const open = cycles.at(-1);
  if (exitCode === 0) {
    const committed = readAuditLog().at(-1)?.cycle_id ?? null;
    assert(committed !== null && open !== undefined && open.cycle_id === committed, "opened receipt requires the last cycle committed by this run");
    return { status: "opened", cycle_id: committed, sites: open.sites.map((site) => site.site_id) };
  }
  assert(output.includes("UPDATE_CYCLE_OPEN") && open !== undefined && open.sites.some((site) => site.state === "open"), "non-open refusals produce no receipt");
  return { status: "open_exists", cycle_id: open.cycle_id, sites: open.sites.filter((site) => site.state === "open").map((site) => site.site_id) };
};
const stateField = (path: string, key: string): string | null => readFileSync(path, "utf8").match(new RegExp(`^${key}:\\s*(\\S+)`, "m"))?.[1] ?? null;
const sandboxSpecRoot = (): string => mkdtempSync(join(tmpdir(), "cadence-spec-"));
// The parent runs from the seo workspace, so the sandbox seeds the root
// sentinel declaring it; enter-blueprint then writes the workspace runtime
// state.md under the sandboxed spec root. Without the seed the bare blueprint
// name cannot resolve to the seo package.
const runSandboxEntry = (): { readonly exitCode: number; readonly stdout: string; readonly sandbox: string } => {
  const sandbox = sandboxSpecRoot();
  mkdirSync(join(sandbox, "orchestrator"), { recursive: true });
  writeFileSync(join(sandbox, "orchestrator", "state.md"), "---\nworkspace: seo\n---\n");
  const env = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  delete env.TAMDOMA_TEST_NOW_MS;
  env[TEST_SPEC_ROOT_ENV] = sandbox;
  const result = spawnSync(["bun", ".claude/workflow/scripts/enter-blueprint.ts", "satellite-network-v2", "--bind", `network_id=${t11NetworkId}`], { stdout: "pipe", stderr: "pipe", env });
  return { exitCode: result.exitCode ?? 1, stdout: `${result.stdout.toString()}\n${result.stderr.toString()}`, sandbox };
};
const blueprintText = readFileSync(".claude/workspaces/seo/blueprints/satellite-network-v2.md", "utf8");
const firstPhaseName = blueprintText.match(/^ {2}- name: (\S+)/m)?.[1];
assert(firstPhaseName !== undefined, "v2 manifest must declare phases");

regenerate();
const t11Apply = spawnEngine(["--apply"]);
assert(t11Apply.exitCode === 0, `--apply failed\n${t11Apply.output}`);
const t11Opened = cadenceReceipt(t11Apply.exitCode, t11Apply.output);
assert(t11Opened.status === "opened", "first receipt must be opened");
const t11CycleId = t11Opened.cycle_id;
assert(t11CycleId !== null, "opened receipt must carry a cycle_id");
const t11OpenedAt = Date.parse(readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles[0].opened_at);
const t11Hashes = new Map(hashedRunPaths.map((path) => [path, hashFile(path)]));
const t11Rerun = spawnEngine(["--apply"]);
assert(t11Rerun.exitCode !== 0 && t11Rerun.output.includes("UPDATE_CYCLE_OPEN") && t11Rerun.output.includes(t11CycleId), "rerun must refuse UPDATE_CYCLE_OPEN naming the same cycle");
for (const [path, hash] of t11Hashes) assert(hashFile(path) === hash, `open-existing rerun must not touch ${path}`);
const t11RerunReceipt = cadenceReceipt(t11Rerun.exitCode, t11Rerun.output);
assert(t11RerunReceipt.status === "open_exists" && t11RerunReceipt.cycle_id === t11CycleId, "rerun receipt must be open_exists for the same cycle");
assert(JSON.stringify(t11RerunReceipt.sites) === JSON.stringify(t11Opened.sites), "open_exists sites must be the committed site ids");

const realStatePath = join(".spec", "orchestrator", "state.md");
const realStateBefore = existsSync(realStatePath) ? hashFile(realStatePath) : null;
const t11Entry = runSandboxEntry();
assert(t11Entry.exitCode === 0, `sandboxed enter-blueprint failed\n${t11Entry.stdout}`);
const t11StatePath = join(t11Entry.sandbox, "workspaces", "seo", "orchestrator", "state.md");
assert(existsSync(t11StatePath), "sandbox entry must write the seo runtime state.md");
const t11StateText = readFileSync(t11StatePath, "utf8");
assert(stateField(t11StatePath, "blueprint") === "satellite-network-v2", "state.md must enter satellite-network-v2");
assert(t11StateText.match(/^ {2}network_id:\s*"?([^"\n]+?)"?$/m)?.[1] === t11NetworkId, "state.md must bind network_id to this network");
assert(stateField(t11StatePath, "phase") === firstPhaseName, "entry without --at lands at phases[0]");
const t11EnteredAt = Number(stateField(t11StatePath, "phase_entered_at"));
assert(Number.isFinite(t11EnteredAt) && t11EnteredAt > t11OpenedAt, "phase_entered_at must be newer than the cycle opened_at");
assert((existsSync(realStatePath) ? hashFile(realStatePath) : null) === realStateBefore, "sandboxed entry must not touch the real .spec");
const parentShouldEnter = !(
  stateField(t11StatePath, "blueprint") === "satellite-network-v2" &&
  t11StateText.match(/^ {2}network_id:\s*"?([^"\n]+?)"?$/m)?.[1] === t11NetworkId &&
  Number(stateField(t11StatePath, "phase_entered_at")) > t11OpenedAt
);
assert(!parentShouldEnter, "mirrored parent skip must decline re-entry");
assert(Number(stateField(t11StatePath, "phase_entered_at")) === t11EnteredAt, "skipped entry leaves entered_at unchanged");
rmSync(t11Entry.sandbox, { recursive: true, force: true });

// T12: two-network isolation. A second network seeded beside the fixture takes
// no writes: the rerun receipt names only network A, and the sandboxed entry
// binds only A's network_id.
const t12NetworkBId = "fixture-drip-2026-q2-b";
const t12BRoot = join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", t12NetworkBId);
mkdirSync(t12BRoot, { recursive: true });
const t12AConfig = readJson<Record<string, unknown>>(configPath);
const t12ALedger = readJson<Record<string, unknown>>(ledgerPath);
writeJson(join(t12BRoot, "satellite-network-config.json"), { ...t12AConfig, network_id: t12NetworkBId });
writeJson(join(t12BRoot, "ledger.json"), { ...t12ALedger, network_id: t12NetworkBId });
const t12BPaths = [join(t12BRoot, "satellite-network-config.json"), join(t12BRoot, "ledger.json")];
const t12BHashes = t12BPaths.map((path) => hashFile(path));
const t12Rerun = spawnEngine(["--apply"]);
assert(t12Rerun.exitCode !== 0 && t12Rerun.output.includes("UPDATE_CYCLE_OPEN"), "rerun against open cycle A must refuse");
assert(!t12Rerun.output.includes(t12NetworkBId), "engine output must not name network B");
const t12Receipt = cadenceReceipt(t12Rerun.exitCode, t12Rerun.output);
assert(t12Receipt.status === "open_exists" && t12Receipt.cycle_id === t11CycleId, "receipt must name network A's open cycle");
const t12LastLog = readFileSync(logPath, "utf8").trim().split(/\r?\n/).at(-1) ?? "";
assert(JSON.parse(t12LastLog).network_id === t11NetworkId, "receipt data must come from network A's log");
const t12Entry = runSandboxEntry();
assert(t12Entry.exitCode === 0, `sandboxed enter-blueprint failed\n${t12Entry.stdout}`);
const t12StatePath = join(t12Entry.sandbox, "workspaces", "seo", "orchestrator", "state.md");
const t12StateText = readFileSync(t12StatePath, "utf8");
assert(t12StateText.match(/^ {2}network_id:\s*"?([^"\n]+?)"?$/m)?.[1] === t11NetworkId && !t12StateText.includes(t12NetworkBId), "entry binding must name network A only");
for (let index = 0; index < t12BPaths.length; index += 1) {
  assert(hashFile(t12BPaths[index]) === t12BHashes[index], `network B file unchanged: ${t12BPaths[index]}`);
}
rmSync(t12Entry.sandbox, { recursive: true, force: true });

// --- legacy ban-source compat (brief criteria 3-6) -------------------------
// A pre-dda95eaaa drip_cadence: a path-sourced ban list plus the retired keys
// pointing at missing files. Only banned_outbound_domains_path is still read.
const engineScriptPath = fileURLToPath(new URL("../scripts/run-drip-cadence.ts", import.meta.url));
const proposalContextScriptPath = fileURLToPath(new URL("../scripts/proposal-context.ts", import.meta.url));
const legacyCadence = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  quarter_length_days: 90,
  new_article_count_per_quarter: [4, 8],
  refresh_cap_per_page_days: 30,
  internal_link_count_per_quarter: [10, 30],
  internal_link_recency_window_days: 180,
  outbound_authority_count_per_quarter: [4, 10],
  dilutor_refresh_quarter_days: 90,
  page_inventory_freshness_threshold_days: 30,
  approved_authority_pool_path: "legacy-missing/approved-authority-pool.json",
  approved_dilutor_pool_path: "legacy-missing/approved-dilutor-pool.json",
  banned_outbound_domains_path: "legacy/banned-domains.json",
  site_domain_list_path: "legacy-missing/site-domains.json",
  page_inventory_path_pattern: "legacy-missing/<site_id>/page-inventory.json",
  ...overrides
});
const spawnEngineAt = (cwd: string, args: readonly string[]): { readonly exitCode: number; readonly output: string } => {
  const result = spawnSync(["bun", engineScriptPath, "--network-id", networkId, ...args], { cwd, stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  return { exitCode: result.exitCode ?? 1, output: `${result.stdout.toString()}\n${result.stderr.toString()}` };
};
// regenerate() wipes fixtureRoot, so the domains file lands after each
// regenerate() that precedes a leg reading it.
const legacyDomainsPath = join(fixtureRoot, "legacy", "banned-domains.json");
const writeLegacyDomains = (): void => {
  mkdirSync(dirname(legacyDomainsPath), { recursive: true });
  writeFileSync(legacyDomainsPath, JSON.stringify({ domains: ["banned.example"] }));
};

// C3 legacy arm: the context publishes the path-sourced domain and the engine
// rejects a proposal targeting it with BANNED_DOMAIN_TARGET. The inline arm is
// the existing fixture refusal plus run-real-inputs C3.
regenerate();
writeLegacyDomains();
patchConfig((config) => ({ ...config, drip_cadence: legacyCadence() }));
const legacyContext = JSON.parse(run([proposalContextScriptPath, "--network-id", networkId])) as { banned_domains: readonly string[] };
assert(legacyContext.banned_domains.includes("banned.example"), "proposal context must publish the legacy path domains, got: " + JSON.stringify(legacyContext.banned_domains));
mutateSite("site-1", (site) => ({
  ...site,
  outbound_authority_links: [{ idea_id: "legacy-authority-banned", source_page_id: "home", target_url: "https://banned.example/resource", anchor_text_options: ["banned target"], authority_rationale: "Fixture violation.", source_url: "https://banned.example/resource" }]
}));
runExpectFailure(engineArgs(), "BANNED_DOMAIN_TARGET");

// C4: the relative path resolves against the fixture repo root even when the
// engine runs from a different cwd; an absolute path is used as given.
regenerate();
writeLegacyDomains();
patchConfig((config) => ({ ...config, drip_cadence: legacyCadence() }));
const foreignCwd = mkdtempSync(join(tmpdir(), "drip-foreign-cwd-"));
const foreignRun = spawnEngineAt(foreignCwd, ["--dry-run"]);
assert(foreignRun.exitCode === 0, `legacy relative path must resolve against the repo root under a foreign cwd\n${foreignRun.output}`);
patchConfig((config) => ({ ...config, drip_cadence: legacyCadence({ banned_outbound_domains_path: legacyDomainsPath }) }));
const absoluteRun = spawnEngineAt(foreignCwd, ["--dry-run"]);
assert(absoluteRun.exitCode === 0, `legacy absolute path must be used as given\n${absoluteRun.output}`);

// C5 cadence arms: dual source, neither source, a missing file and a malformed
// file each refuse before any cadence write naming the cause; a legacy
// {"domains": []} file is an accepted empty policy.
regenerate();
patchConfig((config) => ({ ...config, drip_cadence: legacyCadence({ banned_outbound_domains: ["other.example"] }) }));
const dualOutput = runExpectFailure(engineArgs(["--dry-run"]), "banned_outbound_domains");
assert(dualOutput.includes("banned_outbound_domains_path"), "dual-source refusal must name both keys");
regenerate();
patchConfig((config) => ({ ...config, drip_cadence: legacyCadence({ banned_outbound_domains_path: undefined }) }));
const neitherOutput = runExpectFailure(engineArgs(["--dry-run"]), "MISSING_INPUT");
assert(neitherOutput.includes("banned_outbound_domains"), "no-source refusal must name the ban keys");
regenerate();
patchConfig((config) => ({ ...config, drip_cadence: legacyCadence({ banned_outbound_domains_path: "legacy/missing-domains.json" }) }));
const missingFileOutput = runExpectFailure(engineArgs(["--dry-run"]), "MISSING_INPUT");
assert(missingFileOutput.includes("missing-domains.json"), "missing legacy file must be refused by path");
regenerate();
mkdirSync(join(fixtureRoot, "legacy"), { recursive: true });
writeFileSync(join(fixtureRoot, "legacy", "malformed-domains.json"), JSON.stringify({ entries: ["banned.example"] }));
patchConfig((config) => ({ ...config, drip_cadence: legacyCadence({ banned_outbound_domains_path: "legacy/malformed-domains.json" }) }));
const malformedFileOutput = runExpectFailure(engineArgs(["--dry-run"]), "malformed-domains.json");
assert(malformedFileOutput.includes("INVALID_INPUT"), "malformed legacy file must be refused INVALID_INPUT");
regenerate();
mkdirSync(join(fixtureRoot, "legacy"), { recursive: true });
writeFileSync(join(fixtureRoot, "legacy", "empty-domains.json"), JSON.stringify({ domains: [] }));
patchConfig((config) => ({ ...config, drip_cadence: legacyCadence({ banned_outbound_domains_path: "legacy/empty-domains.json" }) }));
const emptyPolicySites = (JSON.parse(runEngine(["--dry-run"])) as { readonly sites: readonly unknown[] }).sites;
assert(emptyPolicySites.length === 5, "a legacy empty domains file must be an accepted empty policy");

// C6: the retired site-domain-list and page-inventory keys point at missing
// files in every legacy leg above and cadence still runs; the acceptance run
// is the foreign-cwd and empty-policy runs. Restore the canonical config.
regenerate();

console.log("drip fixture smoke: ok");
