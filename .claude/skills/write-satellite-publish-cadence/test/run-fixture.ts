#!/usr/bin/env bun

import { createHash } from "crypto";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join, resolve } from "path";
import { spawnSync } from "bun";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";
import { pageBodySha256 } from "../../write-satellite-content/scripts/content-weaver-contract";
import { closeCycleSite, type UpdateCycle } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import { updateNetworkLedger } from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";

// The fixture is regenerated into a private os.tmpdir() root, never the committed copy.
const scratchRoot = mkdtempSync(join(tmpdir(), "drip-cadence-fixture-"));
process.on("exit", () => rmSync(scratchRoot, { recursive: true, force: true }));
const fixtureRoot = join(scratchRoot, "fixture");
const replayCannedDir = join(scratchRoot, "replay-canned-llm-output");
// D8 canonical layout: the network control root sits under the fixture's .spec,
// the site artifact roots under the fixture root, and the canned envelopes in
// the sibling directory the engine reads next to the control root.
const networkId = "fixture-drip-2026-q2";
const root = join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", networkId);
const cannedDir = join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", "canned-llm-output");
const ledgerPath = join(root, "ledger.json");
const configPath = join(root, "satellite-network-config.json");
const fixtureEnv = {
  ...process.env,
  CLAUDE_PROJECT_DIR: resolve(fixtureRoot),
  TAMDOMA_TEST_SPEC_ROOT: join(resolve(fixtureRoot), ".spec"),
  DRIP_CADENCE_FIXTURE_NOW: "2026-05-20T00:00:00.000Z"
};
const siteRootFor = (siteId: string): string => join(fixtureRoot, "seo", "satellite-network", "fixture-drip-2026-q2", siteId);
type PromptTemplateName = "new-article" | "refresh-without-rewrite" | "internal-linking" | "outbound-authority-linking" | "dilutor-refresh";
type TypedEmptyBundle = {
  readonly model_used: string;
  readonly output_mode: "typed_empty";
  readonly prompt_template_version: string;
};
type AuditLogEntry = {
  readonly run_id: string;
  readonly cycle_id: string | null;
  readonly titles_dropped_duplicate: number;
  readonly started_at: string;
  readonly finished_at: string;
  readonly runtime_ms: number;
  readonly trigger_reason: string;
  readonly prompt_template_version: Record<PromptTemplateName, string>;
};

const run = (args: readonly string[]): string => {
  const result = spawnSync(["bun", ...args], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  if (result.exitCode !== 0) {
    throw new Error(`${args.join(" ")} failed\n${result.stdout.toString()}\n${result.stderr.toString()}`);
  }
  return result.stdout.toString();
};

const hashFile = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");
const runExpectFailure = (args: readonly string[], expectedCode: string, unchangedPaths: readonly string[] = []): string => {
  const hashedBefore = new Map(unchangedPaths.map((path) => [path, existsSync(path) ? hashFile(path) : null]));
  const result = spawnSync(["bun", ...args], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  if (result.exitCode === 0) {
    throw new Error(`${args.join(" ")} unexpectedly passed\n${result.stdout.toString()}`);
  }
  const output = `${result.stdout.toString()}\n${result.stderr.toString()}`;
  if (!output.includes(expectedCode)) {
    throw new Error(`${args.join(" ")} failed without ${expectedCode}\n${output}`);
  }
  for (const [path, hash] of hashedBefore) {
    const after = existsSync(path) ? hashFile(path) : null;
    assert(after === hash, `${expectedCode} failure must not change ${path}`);
  }
  const logPath = join(root, "drip-cadence.log.jsonl");
  const site1BundlePath = join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json");
  if (!hashedBefore.has(logPath)) assert(!existsSync(logPath), `${expectedCode} failure must not append audit log`);
  if (!hashedBefore.has(site1BundlePath)) assert(!existsSync(site1BundlePath), `${expectedCode} failure must not write artifacts`);
  return output;
};

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const writeJson = (path: string, value: unknown): void => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
const cannedPath = (template: PromptTemplateName): string =>
  join(cannedDir, `${hashFile(join(".claude/skills/write-satellite-publish-cadence/kit/prompt-templates", `${template}.md`))}.json`);
const replaceCannedSuggestions = (template: PromptTemplateName, suggestions: readonly Record<string, unknown>[]): void => {
  const path = cannedPath(template);
  const canned = readJson<Record<string, unknown>>(path);
  writeJson(path, { ...canned, suggestions });
};
// A config edit invalidates the ledger's recorded config_hash, which the engine
// checks before reading any other input; rewrite it with the edit.
const patchConfig = (patch: (config: Record<string, unknown>) => Record<string, unknown>): void => {
  const next = patch(readJson<Record<string, unknown>>(configPath));
  writeJson(configPath, next);
  writeJson(ledgerPath, { ...readJson<Record<string, unknown>>(ledgerPath), config_hash: sha256(stableJsonForHash(next as never)) });
};
const assert: (condition: boolean, message: string) => asserts condition = (condition, message) => {
  if (!condition) throw new Error(message);
};
const regenerate = (): void => {
  run([".claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts", fixtureRoot, replayCannedDir]);
};
const runEngine = (args: readonly string[] = []): string =>
  run([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, ...args]);
const readAuditLog = (): readonly AuditLogEntry[] =>
  readFileSync(join(root, "drip-cadence.log.jsonl"), "utf8").trim().split(/\r?\n/).map((line) => JSON.parse(line) as AuditLogEntry);
const suggestionCounts = (bundle: {
  readonly new_articles: readonly unknown[];
  readonly refresh_without_rewrite: readonly unknown[];
  readonly internal_links: readonly unknown[];
  readonly outbound_authority_links: readonly unknown[];
  readonly dilutor_refreshes: readonly unknown[];
}): readonly number[] => [
  bundle.new_articles.length,
  bundle.refresh_without_rewrite.length,
  bundle.internal_links.length,
  bundle.outbound_authority_links.length,
  bundle.dilutor_refreshes.length
];
const runConcurrentWet = async (): Promise<void> => {
  const first = Bun.spawn(["bun", ".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  const second = Bun.spawn(["bun", ".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  const exitCodes = await Promise.all([first.exited, second.exited]);
  if (exitCodes.some((exitCode) => exitCode !== 0)) {
    throw new Error(`concurrent wet run failed: ${exitCodes.join(",")}`);
  }
};

run([".claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts"]);
regenerate();
run([".claude/skills/write-satellite-publish-cadence/scripts/validate-schemas.ts", fixtureRoot]);
assert(!existsSync(join(root, "drip-cadence.log.jsonl")), "fixture starts with no audit log");

const dryRunOutput = runEngine(["--dry-run"]);
const dryRunProposal = JSON.parse(dryRunOutput) as { readonly bundles: readonly { readonly site_id: string; readonly new_articles: readonly unknown[]; readonly refresh_without_rewrite: readonly unknown[]; readonly internal_links: readonly unknown[]; readonly outbound_authority_links: readonly unknown[]; readonly dilutor_refreshes: readonly unknown[] }[] };
assert(dryRunProposal.bundles.length === 5, "dry-run should emit full and typed-empty bundles");
assert(!existsSync(join(root, "drip-cadence.log.jsonl")), "dry-run must not append audit log");
assert(!existsSync(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json")), "dry-run must not write artifacts");

const beforeWetLedger = hashFile(ledgerPath);
const wetOutput = runEngine();
assert(hashFile(ledgerPath) === beforeWetLedger, "wet run without --apply must not mutate ledger");
assert(wetOutput.includes("sites_processed=5"), "site-1, site-2, site-9 full plus site-3, site-5 typed-empty must process");
assert(wetOutput.includes("sites_skipped=4"), "only skipped-state sites sit out a fresh run");
assert(existsSync(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json")), "site-1 artifact missing");
assert(existsSync(join(siteRootFor("site-2"), "09-maintenance/drip-suggestions.json")), "site-2 artifact missing");
assert(existsSync(join(siteRootFor("site-3"), "09-maintenance/drip-suggestions.json")), "site-3 paused typed-empty artifact missing");
assert(existsSync(join(siteRootFor("site-5"), "09-maintenance/drip-suggestions.json")), "site-5 halted typed-empty artifact missing");
assert(existsSync(join(siteRootFor("site-9"), "09-maintenance/drip-suggestions.json")), "site-9 handed-off pending artifact missing");
const wetSite1 = readJson<{ readonly new_articles: readonly unknown[]; readonly refresh_without_rewrite: readonly unknown[]; readonly internal_links: readonly unknown[]; readonly outbound_authority_links: readonly unknown[]; readonly dilutor_refreshes: readonly unknown[] }>(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json"));
const drySite1 = dryRunProposal.bundles.find((bundle) => bundle.site_id === "site-1");
assert(drySite1 !== undefined, "dry-run site-1 proposal missing");
assert(JSON.stringify(suggestionCounts(wetSite1)) === JSON.stringify(suggestionCounts(drySite1)), "dry-run and wet-run proposal counts diverged");
assert(existsSync(join(root, "drip-cadence.log.jsonl")), "wet run audit log missing");
const firstWetLog = readAuditLog()[0];
assert(firstWetLog.trigger_reason === "scheduled_quarterly", "fresh fixture run should be scheduled_quarterly");
assert(firstWetLog.cycle_id === null, "non-apply run must not record a cycle");
// L2: identical canned titles dedup across sites; site-2 and site-9 each drop all four drafts.
assert(firstWetLog.titles_dropped_duplicate === 8, "cross-site draft dedup must drop site-2 and site-9 canned titles");
assert(firstWetLog.finished_at >= firstWetLog.started_at, "finished_at must not precede started_at");
assert(firstWetLog.finished_at !== firstWetLog.started_at, "full wet run must record a distinct finished_at");
assert(firstWetLog.runtime_ms > 0, "full wet run must record positive runtime_ms");
assert(Object.keys(firstWetLog.prompt_template_version).sort().join(",") === ["dilutor-refresh", "internal-linking", "new-article", "outbound-authority-linking", "refresh-without-rewrite"].sort().join(","), "run log must expose all five prompt template versions");
const wetSite2 = readJson<{ readonly output_mode: string; readonly new_articles: readonly unknown[] }>(join(siteRootFor("site-2"), "09-maintenance/drip-suggestions.json"));
assert(wetSite2.output_mode === "full" && wetSite2.new_articles.length === 0, "site-2 new articles must dedup empty in-fixture");
assert(!existsSync(join(siteRootFor("site-4"), "09-maintenance/drip-suggestions.json")), "live/archived site should be skipped");
assert(!existsSync(join(siteRootFor("site-6"), "09-maintenance/drip-suggestions.json")), "tearing_down site should be skipped");
assert(!existsSync(join(siteRootFor("site-7"), "09-maintenance/drip-suggestions.json")), "archived site should be skipped");
assert(!existsSync(join(siteRootFor("site-8"), "09-maintenance/drip-suggestions.json")), "aborted site should be skipped");
const pausedBundle = readJson<TypedEmptyBundle>(join(siteRootFor("site-3"), "09-maintenance/drip-suggestions.json"));
const haltedBundle = readJson<TypedEmptyBundle>(join(siteRootFor("site-5"), "09-maintenance/drip-suggestions.json"));
assert(pausedBundle.output_mode === "typed_empty" && pausedBundle.model_used === "not_applicable" && pausedBundle.prompt_template_version === "not_applicable", "paused typed-empty bundle must use non-LLM sentinel provenance");
assert(haltedBundle.output_mode === "typed_empty" && haltedBundle.model_used === "not_applicable" && haltedBundle.prompt_template_version === "not_applicable", "halted typed-empty bundle must use non-LLM sentinel provenance");
run([".claude/skills/write-satellite-publish-cadence/scripts/validate-schemas.ts", fixtureRoot]);

const beforeApplyLedger = hashFile(ledgerPath);
const applyOutput = runEngine(["--apply", "--force"]);
assert(hashFile(ledgerPath) !== beforeApplyLedger, "--apply must mutate ledger");
assert(readFileSync(ledgerPath, "utf8").includes("\"drip_last_run_ts\": \"20"), "ledger timestamp patch missing");
assert(applyOutput.includes("ledger_patches=2"), "only the two live full sites take the drip stamp");
assert(!applyOutput.includes("cycle_id=null"), "0.4.0 --apply must commit a cycle");
const appliedLog = readAuditLog().at(-1);
assert(appliedLog !== undefined && appliedLog.cycle_id !== null && appliedLog.cycle_id === appliedLog.run_id, "committed run must log cycle_id equal to run_id");
const appliedCycles = readJson<{ readonly update_cycles: readonly { readonly cycle_id: string; readonly sites: readonly { readonly site_id: string }[] }[] }>(ledgerPath).update_cycles;
assert(appliedCycles.length === 1 && appliedCycles[0].cycle_id === appliedLog.cycle_id, "--apply must append one ledger cycle");
assert(JSON.stringify(appliedCycles[0].sites.map((site) => site.site_id).sort()) === JSON.stringify(["site-1", "site-2"]), "cycle members must be the live full sites with ideas");
for (const site of appliedCycles[0].sites) {
  await updateNetworkLedger(ledgerPath, (current) => closeCycleSite(current, appliedCycles[0].cycle_id, site.site_id, "deployed"));
}

const cadenceCurrentOutput = runEngine();
assert(cadenceCurrentOutput.includes("sites_skipped=6"), "recent active full sites should be cadence-skipped");

const site1PersonaPath = join(siteRootFor("site-1"), "01-persona/persona.json");
const site1Persona = readJson<{ readonly _schema_version: string; readonly persona_id: string; readonly business_name: string; readonly voice: string }>(site1PersonaPath);
writeJson(site1PersonaPath, { ...site1Persona, voice: "changed practical local service guidance" });
const personaChangedOutput = runEngine();
assert(personaChangedOutput.includes("trigger_reason=persona_content_changed"), "persona hash change must trigger a fresh run");

regenerate();
await runConcurrentWet();
assert(readFileSync(join(root, "drip-cadence.log.jsonl"), "utf8").trim().split(/\r?\n/).length === 2, "concurrent wet runs should append two audit log entries");
JSON.parse(readFileSync(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json"), "utf8"));

regenerate();
const authorityPath = join(root, "approved-authority-pool.json");
replaceCannedSuggestions("outbound-authority-linking", [
  {
    idea_id: "fixture-authority-sibling",
    source_page_id: "home",
    target_url: "https://site-2.example/resource",
    target_domain: "site-2.example",
    anchor_text_options: ["sibling target"],
    authority_rationale: "Fixture violation."
  }
]);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "SATELLITE_SIBLING_TARGET");

regenerate();
replaceCannedSuggestions("outbound-authority-linking", [
  {
    idea_id: "fixture-authority-banned",
    source_page_id: "home",
    target_url: "https://banned.example/resource",
    target_domain: "banned.example",
    anchor_text_options: ["banned target"],
    authority_rationale: "Fixture violation."
  }
]);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "BANNED_DOMAIN_TARGET");

regenerate();
const missingEvidencePool = readJson<{ readonly entries: readonly Record<string, unknown>[] } & Record<string, unknown>>(authorityPath);
const { source_url, ...entryMissingEvidence } = missingEvidencePool.entries[0];
writeJson(authorityPath, { ...missingEvidencePool, entries: [entryMissingEvidence] });
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "AUTHORITY_POOL_EVIDENCE_MISSING");

regenerate();
replaceCannedSuggestions("internal-linking", [
  {
    idea_id: "fixture-self-target",
    source_page_id: "home",
    target_page_id: "home",
    anchor_text_options: ["self target"],
    topical_authority_rationale: "Fixture violation."
  }
]);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "SELF_TARGET_INTERNAL_LINK");

regenerate();
const dilutorPath = join(root, "approved-dilutor-pool.json");
replaceCannedSuggestions("dilutor-refresh", [
  {
    idea_id: "fixture-dilutor-self",
    replace_url: "https://old-dilutor.example/resource",
    candidates: [
      { url: "https://old-dilutor.example/resource", title: "Self replacement", verified: false },
      { url: "https://epa.gov/example", title: "Indoor air quality", verified: false },
      { url: "https://energy.gov/other", title: "Energy savings", verified: false }
    ],
    rationale: "Fixture violation."
  }
]);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "SELF_REPLACEMENT_DILUTOR");

regenerate();
replaceCannedSuggestions("dilutor-refresh", [
  {
    idea_id: "fixture-dilutor-banned",
    replace_url: "https://old-dilutor.example/resource",
    candidates: [
      { url: "https://banned.example/resource", title: "Banned candidate", verified: false },
      { url: "https://epa.gov/example", title: "Indoor air quality", verified: false },
      { url: "https://energy.gov/other", title: "Energy savings", verified: false }
    ],
    rationale: "Fixture violation."
  }
]);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "BANNED_DOMAIN_TARGET");

regenerate();
patchConfig((config) => ({ ...config, drip_cadence: { ...config.drip_cadence as Record<string, unknown>, internal_link_count_per_quarter: [0, 0] } }));
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "CAP_OVERFLOW");

regenerate();
unlinkSync(authorityPath);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "MISSING_INPUT");
regenerate();
unlinkSync(dilutorPath);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "MISSING_INPUT");
regenerate();
patchConfig((config) => {
  const { banned_outbound_domains: _droppedBanPolicy, ...cadence } = config.drip_cadence as Record<string, unknown>;
  return { ...config, drip_cadence: cadence };
});
const missingBanPolicyOutput = runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "MISSING_INPUT");
assert(missingBanPolicyOutput.includes("banned_outbound_domains"), "MISSING_INPUT must name the ban-policy config key");
regenerate();
unlinkSync(ledgerPath);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "MISSING_INPUT");
regenerate();
unlinkSync(site1PersonaPath);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "MISSING_INPUT");

// T1: a full site whose sitemap exists but weave manifest is missing halts
// MISSING_INPUT naming the file before any log or artifact write.
regenerate();
unlinkSync(join(siteRootFor("site-1"), "04-content", "weave-manifest.json"));
const missingManifestOutput = runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId], "MISSING_INPUT");
assert(missingManifestOutput.includes("weave-manifest.json"), "MISSING_INPUT must name the manifest file");

// A-F1: a corrupt sitemap on skipped site-7 is tolerated: the run exits
// 0, live bundles are written, and the site contributes no dedup titles.
regenerate();
const site7SitemapPath = join(siteRootFor("site-7"), "03-ia", "sitemap.json");
writeFileSync(site7SitemapPath, "not-json{{{\n");
const corruptSitemapOutput = runEngine();
assert(corruptSitemapOutput.includes("sites_processed=5") && corruptSitemapOutput.includes("sites_skipped=4"), "corrupt skipped-site sitemap must not change processed or skipped counts");
for (const siteId of ["site-1", "site-2", "site-3", "site-5", "site-9"]) {
  assert(existsSync(join(siteRootFor(siteId), "09-maintenance", "drip-suggestions.json")), `bundle must be written for ${siteId} despite corrupt site-7 sitemap`);
}
const corruptSitemapLog = readAuditLog().at(-1);
assert(corruptSitemapLog !== undefined && corruptSitemapLog.titles_dropped_duplicate === 8, "site-7 contributes no dedup titles; drop count holds at the L2 baseline");
regenerate();
assert(JSON.parse(readFileSync(site7SitemapPath, "utf8")).site_id === "site-7", "regenerate must restore the site-7 sitemap");

// T2: a canned new_article title equal to a sibling display_title is dropped;
// the logged duplicate-drop count rises above the L2 baseline of 8.
regenerate();
const siblingTitle = readJson<{ readonly pages: readonly { readonly display_title: string }[] }>(join(siteRootFor("site-2"), "03-ia", "sitemap.json")).pages[0].display_title;
const newArticleCanned = readJson<{ readonly suggestions: readonly Record<string, unknown>[] }>(cannedPath("new-article"));
replaceCannedSuggestions("new-article", [
  ...newArticleCanned.suggestions,
  {
    idea_id: "fixture-new-sibling-title",
    subject: "Sibling subject",
    title: siblingTitle,
    slug: "sibling-title-draft",
    page_kind: "article",
    group: "hvac maintenance",
    topic_tags: ["hvac"],
    rationale: "Duplicates a sibling sitemap display_title."
  }
]);
runEngine();
const duplicateTitleLog = readAuditLog().at(-1);
assert(duplicateTitleLog !== undefined && duplicateTitleLog.titles_dropped_duplicate === 11, "sibling-title draft must raise the drop count (8 baseline + 3 sites dropping the dup)");
const t2Site1 = readJson<{ readonly new_articles: readonly { readonly title: string }[] }>(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json"));
assert(t2Site1.new_articles.length === 4 && !t2Site1.new_articles.some((suggestion) => suggestion.title === siblingTitle), "site-1 must keep its own titles and drop the sibling-titled draft");

// T2b: a canned new_article slug equal to a sitemap slug drops on the slug
// arm alone; the title is fresh. "maintenance" exists in every sitemap, so
// each of the three full sites drops the draft once.
regenerate();
const slugCollisionTitle = "Slug collision draft title";
replaceCannedSuggestions("new-article", [
  ...readJson<{ readonly suggestions: readonly Record<string, unknown>[] }>(cannedPath("new-article")).suggestions,
  {
    idea_id: "fixture-new-slug-collision",
    subject: "Slug collision subject",
    title: slugCollisionTitle,
    slug: "maintenance",
    page_kind: "article",
    group: "hvac maintenance",
    topic_tags: ["hvac"],
    rationale: "Collides with an existing sitemap slug while keeping a fresh title."
  }
]);
runEngine();
const slugCollisionLog = readAuditLog().at(-1);
assert(slugCollisionLog !== undefined && slugCollisionLog.titles_dropped_duplicate === 11, "slug-collision draft must raise the drop count (8 baseline + 3 sites dropping the slug dup)");
const t2bSite1 = readJson<{ readonly new_articles: readonly { readonly slug: string }[] }>(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json"));
assert(t2bSite1.new_articles.length === 4 && !t2bSite1.new_articles.some((suggestion) => suggestion.slug === "maintenance"), "site-1 must drop the slug-colliding draft");

const hashedRunPaths = [ledgerPath, join(root, "drip-cadence.log.jsonl"), ...["site-1", "site-2", "site-3", "site-5", "site-9"].map((siteId) => join(siteRootFor(siteId), "09-maintenance", "drip-suggestions.json"))];

// T3: --apply with an open cycle refuses UPDATE_CYCLE_OPEN naming the cycle;
// bundle, log, and ledger bytes stay unchanged.
regenerate();
runEngine(["--apply"]);
const openCycleIdValue = readJson<{ readonly update_cycles: readonly { readonly cycle_id: string }[] }>(ledgerPath).update_cycles[0].cycle_id;
const openCycleOutput = runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, "--apply"], "UPDATE_CYCLE_OPEN", hashedRunPaths);
assert(openCycleOutput.includes(openCycleIdValue), "UPDATE_CYCLE_OPEN must name the open cycle");

// T4a: deleting a deployed snapshot halts UPDATE_BASELINE_MISSING naming the site.
regenerate();
rmSync(join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", "fixture-drip-2026-q2", "deployed", "site-1"), { recursive: true, force: true });
const missingBaselineOutput = runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, "--apply"], "UPDATE_BASELINE_MISSING", hashedRunPaths);
assert(missingBaselineOutput.includes("site-1"), "UPDATE_BASELINE_MISSING must name the site");

// T4b: an edited dist file halts UPDATE_BASELINE_MISMATCH naming the site.
regenerate();
appendFileSync(join(siteRootFor("site-2"), "07-build", "dist", "index.html"), "tampered\n");
const mismatchBaselineOutput = runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, "--apply"], "UPDATE_BASELINE_MISMATCH", hashedRunPaths);
assert(mismatchBaselineOutput.includes("site-2"), "UPDATE_BASELINE_MISMATCH must name the site");

// T5: site-9 (handed_off) emits a full bundle but joins no cycle and takes no
// drip stamp. T6 continues on this run's open cycle.
regenerate();
runEngine(["--apply"]);
const t5Ledger = readJson<{ readonly sites: readonly { readonly site_id: string; readonly drip_state: string; readonly drip_last_run_ts: string | null }[]; readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath);
const site9Ledger = t5Ledger.sites.find((site) => site.site_id === "site-9");
assert(site9Ledger !== undefined && site9Ledger.drip_state === "pending" && site9Ledger.drip_last_run_ts === null, "handed-off site must not take the drip stamp");
assert(t5Ledger.update_cycles.length === 1 && !t5Ledger.update_cycles[0].sites.some((site) => site.site_id === "site-9"), "handed-off site must not join the cycle");
const site9Bundle = readJson<{ readonly output_mode: string }>(join(siteRootFor("site-9"), "09-maintenance", "drip-suggestions.json"));
assert(site9Bundle.output_mode === "full", "handed-off site must emit a full bundle");

// T6: closing the cycle via imported closeCycleSite lets a second --apply open
// a new cycle; positional idea_ids recur under both cycle ids.
const firstCycle = t5Ledger.update_cycles[0];
for (const site of firstCycle.sites) {
  await updateNetworkLedger(ledgerPath, (current) => closeCycleSite(current, firstCycle.cycle_id, site.site_id, "deployed"));
}
runEngine(["--apply", "--force"]);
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
const frozenApplyOutput = runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, "--apply", "--force"], "DRIP_APPLY_FROZEN_LEDGER", hashedRunPaths);
assert(frozenApplyOutput.includes("0.3.0"), "DRIP_APPLY_FROZEN_LEDGER must name the ledger version");
const frozenAfter = readJson<{ readonly _schema_version: string } & Record<string, unknown>>(ledgerPath);
assert(frozenAfter._schema_version === "0.3.0" && !("update_cycles" in frozenAfter), "refused --apply must leave the 0.3.0 ledger untouched");
const frozenDryRun = runEngine(["--dry-run", "--force"]);
const frozenDryRunBundles = (JSON.parse(frozenDryRun) as { readonly bundles: readonly { readonly site_id: string; readonly output_mode: string }[] }).bundles;
assert(frozenDryRunBundles.some((bundle) => bundle.site_id === "site-1" && bundle.output_mode === "full"), "0.3.0 --dry-run must still emit full bundles");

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

const bundlePaths = hashedRunPaths.slice(2);
const snapshotBytes = (paths: readonly string[]): Map<string, Buffer> =>
  new Map(paths.filter((path) => existsSync(path)).map((path) => [path, readFileSync(path)]));
const restoreBytes = (universe: readonly string[], snapshot: ReadonlyMap<string, Buffer>): void => {
  for (const path of universe) {
    const bytes = snapshot.get(path);
    if (bytes === undefined) rmSync(path, { force: true });
    else writeFileSync(path, bytes);
  }
};
const spawnEngine = (args: readonly string[]): { readonly exitCode: number; readonly output: string } => {
  const result = spawnSync(["bun", ".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, ...args], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  return { exitCode: result.exitCode, output: `${result.stdout.toString()}\n${result.stderr.toString()}` };
};

// T10a: commit-then-crash rerun. The apply commits cycle C and writes bundles
// plus the log; restoring the pre-run surface bytes simulates a crash before
// the bundle write (D16). The rerun must refuse UPDATE_CYCLE_OPEN naming C
// with every byte unchanged and no second draft.
const t10aSurfaces = [...bundlePaths, join(root, "drip-cadence.log.jsonl")];
const t10aPre = snapshotBytes(t10aSurfaces);
assert(t10aPre.size === 0, "fresh fixture starts with no bundles or log");
runEngine(["--apply"]);
const t10aCycleId = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles[0].cycle_id;
const t10aPost = snapshotBytes(bundlePaths);
assert(t10aPost.size === bundlePaths.length, "--apply must write all five bundles");
restoreBytes(t10aSurfaces, t10aPre);
assert(!existsSync(bundlePaths[0]) && t10aPost.size > 0, "arranged crash state must differ from post-commit bytes");
const t10aOutput = runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, "--apply"], "UPDATE_CYCLE_OPEN", hashedRunPaths);
assert(t10aOutput.includes(t10aCycleId), "T10a refusal must name the committed cycle");

// T10b: bundles-then-crash rerun. The crash lands after the bundle writes but
// before the log append, so only the log line is restored; bundles keep their
// post-run bytes. Same refused rerun, all three surfaces unchanged.
regenerate();
runEngine();
const t10bLogPath = join(root, "drip-cadence.log.jsonl");
const t10bLogPre = readFileSync(t10bLogPath, "utf8");
assert(t10bLogPre.trim().split(/\r?\n/).length === 1, "wet run leaves one pre-apply log line");
runEngine(["--apply"]);
const t10bCycleId = readJson<{ readonly update_cycles: readonly UpdateCycle[] }>(ledgerPath).update_cycles[0].cycle_id;
const t10bPost = snapshotBytes(bundlePaths);
assert(t10bPost.size === bundlePaths.length, "--apply must write all five bundles");
writeFileSync(t10bLogPath, t10bLogPre);
assert(readFileSync(t10bLogPath, "utf8").trim().split(/\r?\n/).length === 1, "arranged state must drop the crash-run log line");
const t10bOutput = runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, "--apply"], "UPDATE_CYCLE_OPEN", hashedRunPaths);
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
  applyCadenceCommit(openLedger, t10cOpen, []);
} catch (error) {
  t10cError = error instanceof Error ? error.message : String(error);
}
assert(t10cError !== null && t10cError.includes("UPDATE_CYCLE_OPEN") && t10cError.includes(t10cOpen.cycle_id), "applyCadenceCommit must refuse UPDATE_CYCLE_OPEN on an open cycle");
assert(hashFile(ledgerPath) === t10cLedgerHash, "refused applyCadenceCommit must not touch the ledger");

regenerate();
const t10cFirst = Bun.spawn(["bun", ".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, "--apply"], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
const t10cSecond = Bun.spawn(["bun", ".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-id", networkId, "--apply"], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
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
// returns C as open-existing without touching ledger, log, or bundles; the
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
  return { exitCode: result.exitCode, stdout: `${result.stdout.toString()}\n${result.stderr.toString()}`, sandbox };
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
const t12LastLog = readFileSync(join(root, "drip-cadence.log.jsonl"), "utf8").trim().split(/\r?\n/).at(-1) ?? "";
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
// T13: per-site canned override wins for its site; the global file still serves the rest.
regenerate();
const t13GlobalPath = cannedPath("refresh-without-rewrite");
const t13GlobalCanned = readJson<Record<string, unknown>>(t13GlobalPath);
const t13SitePath = `${t13GlobalPath.slice(0, -".json".length)}.site-1.json`;
writeJson(t13SitePath, { ...t13GlobalCanned, suggestions: [] });
const t13Dry = JSON.parse(runEngine(["--dry-run"])) as { readonly bundles: readonly { readonly site_id: string; readonly refresh_without_rewrite: readonly unknown[] }[] };
const t13Site1 = t13Dry.bundles.find((bundle) => bundle.site_id === "site-1");
const t13Site2 = t13Dry.bundles.find((bundle) => bundle.site_id === "site-2");
assert(t13Site1 !== undefined && t13Site1.refresh_without_rewrite.length === 0, "per-site canned file must win for its site");
assert(t13Site2 !== undefined && t13Site2.refresh_without_rewrite.length > 0, "global canned file must still serve other sites");
regenerate();
console.log("drip fixture smoke: ok");
