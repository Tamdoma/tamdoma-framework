#!/usr/bin/env bun

import { createHash } from "crypto";
import { existsSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "fs";
import { join, resolve } from "path";
import { spawnSync } from "bun";

const root = ".claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/network";
const fixtureRoot = ".claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture";
const ledgerPath = join(root, "ledger.json");
const fixtureEnv = { ...process.env, CLAUDE_PROJECT_DIR: resolve(fixtureRoot), DRIP_CADENCE_FIXTURE_NOW: "2026-05-20T00:00:00.000Z" };
const siteRootFor = (siteId: string): string => join(fixtureRoot, "seo", "satellite-network", "fixture-drip-2026-q2", siteId);
type PromptTemplateName = "new-article" | "refresh-without-rewrite" | "internal-linking" | "outbound-authority-linking" | "dilutor-refresh";
type TypedEmptyBundle = {
  readonly model_used: string;
  readonly output_mode: "typed_empty";
  readonly prompt_template_version: string;
};
type AuditLogEntry = {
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

const runExpectFailure = (args: readonly string[], expectedCode: string): void => {
  const result = spawnSync(["bun", ...args], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  if (result.exitCode === 0) {
    throw new Error(`${args.join(" ")} unexpectedly passed\n${result.stdout.toString()}`);
  }
  const output = `${result.stdout.toString()}\n${result.stderr.toString()}`;
  if (!output.includes(expectedCode)) {
    throw new Error(`${args.join(" ")} failed without ${expectedCode}\n${output}`);
  }
  assert(!existsSync(join(root, "drip-cadence.log.jsonl")), `${expectedCode} failure must not append audit log`);
  assert(!existsSync(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json")), `${expectedCode} failure must not write artifacts`);
};

const hashFile = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const writeJson = (path: string, value: unknown): void => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
const cannedPath = (template: PromptTemplateName): string =>
  join(fixtureRoot, "canned-llm-output", `${hashFile(join(".claude/skills/write-satellite-publish-cadence/kit/prompt-templates", `${template}.md`))}.json`);
const replaceCannedSuggestions = (template: PromptTemplateName, suggestions: readonly Record<string, unknown>[]): void => {
  const path = cannedPath(template);
  const canned = readJson<Record<string, unknown>>(path);
  writeJson(path, { ...canned, suggestions });
};
const assert: (condition: boolean, message: string) => asserts condition = (condition, message) => {
  if (!condition) throw new Error(message);
};
const regenerate = (): void => {
  run([".claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts"]);
};
const runEngine = (args: readonly string[] = []): string =>
  run([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root, ...args]);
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
  const first = Bun.spawn(["bun", ".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  const second = Bun.spawn(["bun", ".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], { stdout: "pipe", stderr: "pipe", env: fixtureEnv });
  const exitCodes = await Promise.all([first.exited, second.exited]);
  if (exitCodes.some((exitCode) => exitCode !== 0)) {
    throw new Error(`concurrent wet run failed: ${exitCodes.join(",")}`);
  }
};

regenerate();
run([".claude/skills/write-satellite-publish-cadence/scripts/validate-schemas.ts"]);
assert(!existsSync(join(root, "drip-cadence.log.jsonl")), "fixture starts with no audit log");

const dryRunOutput = runEngine(["--dry-run"]);
const dryRunProposal = JSON.parse(dryRunOutput) as { readonly bundles: readonly { readonly site_id: string; readonly new_articles: readonly unknown[]; readonly refresh_without_rewrite: readonly unknown[]; readonly internal_links: readonly unknown[]; readonly outbound_authority_links: readonly unknown[]; readonly dilutor_refreshes: readonly unknown[] }[] };
assert(dryRunProposal.bundles.length === 4, "dry-run should emit full and typed-empty bundles");
assert(!existsSync(join(root, "drip-cadence.log.jsonl")), "dry-run must not append audit log");
assert(!existsSync(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json")), "dry-run must not write artifacts");

const beforeWetLedger = hashFile(ledgerPath);
runEngine();
assert(hashFile(ledgerPath) === beforeWetLedger, "wet run without --apply must not mutate ledger");
assert(existsSync(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json")), "site-1 artifact missing");
assert(existsSync(join(siteRootFor("site-2"), "09-maintenance/drip-suggestions.json")), "site-2 artifact missing");
assert(existsSync(join(siteRootFor("site-3"), "09-maintenance/drip-suggestions.json")), "site-3 paused typed-empty artifact missing");
assert(existsSync(join(siteRootFor("site-5"), "09-maintenance/drip-suggestions.json")), "site-5 halted typed-empty artifact missing");
const wetSite1 = readJson<{ readonly new_articles: readonly unknown[]; readonly refresh_without_rewrite: readonly unknown[]; readonly internal_links: readonly unknown[]; readonly outbound_authority_links: readonly unknown[]; readonly dilutor_refreshes: readonly unknown[] }>(join(siteRootFor("site-1"), "09-maintenance/drip-suggestions.json"));
const drySite1 = dryRunProposal.bundles.find((bundle) => bundle.site_id === "site-1");
assert(drySite1 !== undefined, "dry-run site-1 proposal missing");
assert(JSON.stringify(suggestionCounts(wetSite1)) === JSON.stringify(suggestionCounts(drySite1)), "dry-run and wet-run proposal counts diverged");
assert(existsSync(join(root, "drip-cadence.log.jsonl")), "wet run audit log missing");
const firstWetLog = readAuditLog()[0];
assert(firstWetLog.trigger_reason === "scheduled_quarterly", "fresh fixture run should be scheduled_quarterly");
assert(firstWetLog.finished_at >= firstWetLog.started_at, "finished_at must not precede started_at");
assert(firstWetLog.finished_at !== firstWetLog.started_at, "full wet run must record a distinct finished_at");
assert(firstWetLog.runtime_ms > 0, "full wet run must record positive runtime_ms");
assert(Object.keys(firstWetLog.prompt_template_version).sort().join(",") === ["dilutor-refresh", "internal-linking", "new-article", "outbound-authority-linking", "refresh-without-rewrite"].sort().join(","), "run log must expose all five prompt template versions");
assert(!existsSync(join(siteRootFor("site-4"), "09-maintenance/drip-suggestions.json")), "live/archived site should be skipped");
assert(!existsSync(join(siteRootFor("site-6"), "09-maintenance/drip-suggestions.json")), "tearing_down site should be skipped");
assert(!existsSync(join(siteRootFor("site-7"), "09-maintenance/drip-suggestions.json")), "archived site should be skipped");
assert(!existsSync(join(siteRootFor("site-8"), "09-maintenance/drip-suggestions.json")), "aborted site should be skipped");
const pausedBundle = readJson<TypedEmptyBundle>(join(siteRootFor("site-3"), "09-maintenance/drip-suggestions.json"));
const haltedBundle = readJson<TypedEmptyBundle>(join(siteRootFor("site-5"), "09-maintenance/drip-suggestions.json"));
assert(pausedBundle.output_mode === "typed_empty" && pausedBundle.model_used === "not_applicable" && pausedBundle.prompt_template_version === "not_applicable", "paused typed-empty bundle must use non-LLM sentinel provenance");
assert(haltedBundle.output_mode === "typed_empty" && haltedBundle.model_used === "not_applicable" && haltedBundle.prompt_template_version === "not_applicable", "halted typed-empty bundle must use non-LLM sentinel provenance");
run([".claude/skills/write-satellite-publish-cadence/scripts/validate-schemas.ts"]);

const beforeApplyLedger = hashFile(ledgerPath);
runEngine(["--apply", "--force"]);
assert(hashFile(ledgerPath) !== beforeApplyLedger, "--apply must mutate ledger");
assert(readFileSync(ledgerPath, "utf8").includes("\"drip_last_run_ts\": \"20"), "ledger timestamp patch missing");

const cadenceCurrentOutput = runEngine();
assert(cadenceCurrentOutput.includes("sites_skipped=6"), "recent active full sites should be cadence-skipped");
const cadenceCurrentWithStaleOverrideOutput = runEngine(["--accept-stale-inventory"]);
assert(cadenceCurrentWithStaleOverrideOutput.includes("sites_skipped=6"), "stale-inventory override must not bypass cadence");
assert(!cadenceCurrentWithStaleOverrideOutput.includes("trigger_reason=accept_stale_inventory_override"), "stale-inventory trigger should only be recorded for otherwise eligible runs");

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
const staleInventoryPath = join(siteRootFor("site-1"), "09-maintenance/page-inventory.json");
const staleInventory = readJson<Record<string, unknown>>(staleInventoryPath);
writeJson(staleInventoryPath, { ...staleInventory, last_synced_at: "2025-01-01T00:00:00Z" });
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "STALE_PAGE_INVENTORY");
const staleOverrideOutput = runEngine(["--accept-stale-inventory"]);
assert(staleOverrideOutput.includes("trigger_reason=accept_stale_inventory_override"), "stale override trigger not recorded");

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
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "SATELLITE_SIBLING_TARGET");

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
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "BANNED_DOMAIN_TARGET");

regenerate();
const missingEvidencePool = readJson<{ readonly entries: readonly Record<string, unknown>[] } & Record<string, unknown>>(authorityPath);
const { source_url, ...entryMissingEvidence } = missingEvidencePool.entries[0];
writeJson(authorityPath, { ...missingEvidencePool, entries: [entryMissingEvidence] });
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "AUTHORITY_POOL_EVIDENCE_MISSING");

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
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "SELF_TARGET_INTERNAL_LINK");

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
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "SELF_REPLACEMENT_DILUTOR");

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
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "BANNED_DOMAIN_TARGET");

regenerate();
const configPath = join(root, "network-config.json");
const config = readJson<{ readonly drip_cadence: Record<string, unknown> } & Record<string, unknown>>(configPath);
writeJson(configPath, { ...config, drip_cadence: { ...config.drip_cadence, internal_link_count_per_quarter: [0, 0] } });
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "CAP_OVERFLOW");

regenerate();
unlinkSync(authorityPath);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "MISSING_INPUT");
regenerate();
unlinkSync(dilutorPath);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "MISSING_INPUT");
regenerate();
unlinkSync(join(root, "banned-outbound-domains.json"));
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "MISSING_INPUT");
regenerate();
unlinkSync(staleInventoryPath);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "MISSING_INPUT");
regenerate();
unlinkSync(ledgerPath);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "MISSING_INPUT");
regenerate();
unlinkSync(site1PersonaPath);
runExpectFailure([".claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts", "--network-root", root], "MISSING_INPUT");
regenerate();

rmSync(".temp-drip-dryrun.txt", { force: true });
console.log("drip fixture smoke: ok");
