/**
 * recorded-cadence-chain.test.ts — done-criterion 7: normal verification
 * replays the recorded cadence chain through its real local consumers with
 * no live model. The recorded producer output (a committed proposal
 * envelope) replays through the real engine and the ledger consumers
 * (update_cycles, drip_history, audit log); missing or inconsistent
 * evidence fails by name. It also anchors criterion 1's committed-cycle
 * shape for the live capture.
 */

import { createHash } from "crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { dirname, join, resolve } from "path";
import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "bun";
import { sha256, stableJsonForHash } from "../../../hooks/infrastructure/hash-canonical";

const REPO = resolve(import.meta.dir, "..", "..", "..", "..");
const ENGINE = join(REPO, ".claude", "skills", "write-satellite-publish-cadence", "scripts", "run-drip-cadence.ts");
const RECORDED_DIR = join(REPO, ".claude", "workflow", "scripts", "fixtures", "satellite-update-replay", "proposals");
const NETWORK_ID = "fixture-drip-2026-q2";
const FIXED_NOW = "2026-05-20T00:00:00.000Z";

const scratchRoots: string[] = [];
afterAll(() => {
  for (const root of scratchRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const writeJson = (path: string, value: unknown): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
};
const hashFile = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");

// Reuses proposal-boundary's fixture shape: regenerate, then canonicalize.
const CONTROL = (fixtureRoot: string): string => join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", NETWORK_ID);
const ARTIFACT = (fixtureRoot: string): string => join(fixtureRoot, "seo", "satellite-network", NETWORK_ID);

const envFor = (fixtureRoot: string): Record<string, string> => ({
  ...process.env,
  CLAUDE_PROJECT_DIR: fixtureRoot,
  TAMDOMA_TEST_SPEC_ROOT: join(fixtureRoot, ".spec"),
  DRIP_CADENCE_FIXTURE_NOW: FIXED_NOW
});

const runEngine = (fixtureRoot: string, args: readonly string[]): { exitCode: number; output: string } => {
  const result = spawnSync(["bun", ENGINE, "--network-id", NETWORK_ID, ...args], {
    cwd: REPO,
    env: envFor(fixtureRoot),
    stdout: "pipe",
    stderr: "pipe"
  });
  return { exitCode: result.exitCode ?? 1, output: `${result.stdout.toString()}\n${result.stderr.toString()}` };
};

// The recorded proposal is the committed producer output captured against
// this fixture's page inventory; if the recorded file is absent the replay
// fails by name rather than substituting a fabricated one. The binding
// fields are recomputed against the regenerated ledger (config hashes drift
// whenever fixture inputs change); the recorded payload under replay is the
// ideas themselves.
const loadRecordedProposal = (fixtureRoot: string): Record<string, unknown> => {
  const file = join(RECORDED_DIR, "cycle-1", "drip-proposal.json");
  if (!existsSync(file)) throw new Error(`recorded cadence chain evidence missing: ${file}`);
  const proposal = readJson<Record<string, unknown>>(file);
  const ledger = readJson<{ config_hash: string; updated_at: string }>(join(CONTROL(fixtureRoot), "ledger.json"));
  proposal.input_binding = { config_hash: ledger.config_hash, ledger_updated_at: ledger.updated_at };
  return proposal;
};

const buildFixture = (): string => {
  const scratch = mkdtempSync(join(tmpdir(), "drip-chain-"));
  scratchRoots.push(scratch);
  const fixtureRoot = join(scratch, "fixture");
  const regen = spawnSync(
    ["bun", join(REPO, ".claude", "skills", "write-satellite-publish-cadence", "scripts", "regenerate-fixture.ts"), fixtureRoot, join(scratch, "replay-canned")],
    { cwd: REPO, stdout: "pipe", stderr: "pipe" }
  );
  if (regen.exitCode !== 0) throw new Error(`regenerate-fixture failed\n${regen.stderr.toString()}`);
  const configPath = join(CONTROL(fixtureRoot), "satellite-network-config.json");
  const config = readJson<Record<string, unknown> & { drip_cadence: Record<string, unknown> }>(configPath);
  delete config.drip_cadence.approved_authority_pool_path;
  delete config.drip_cadence.approved_dilutor_pool_path;
  writeJson(configPath, config);
  const ledgerPath = join(CONTROL(fixtureRoot), "ledger.json");
  const ledger = readJson<Record<string, unknown>>(ledgerPath);
  ledger.config_hash = sha256(stableJsonForHash(config as never));
  writeJson(ledgerPath, ledger);
  rmSync(join(CONTROL(fixtureRoot), "approved-authority-pool.json"), { force: true });
  rmSync(join(CONTROL(fixtureRoot), "approved-dilutor-pool.json"), { force: true });
  rmSync(join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", "canned-llm-output"), { recursive: true, force: true });
  writeJson(join(ARTIFACT(fixtureRoot), "00-network", "citations.json"), {
    _schema_version: "1.0.0",
    citations: [
      { url: "https://energy.gov/example", title: "Home energy guidance", source_url: "https://energy.gov/example", observed_at: "2026-05-01" },
      { url: "https://weather.gov/example", title: "Weather guidance", source_url: "https://research.example/weather", observed_at: "2026-05-01" },
      { url: "https://epa.gov/example", title: "Indoor air quality", source_url: "https://research.example/epa", observed_at: "2026-05-01" },
      { url: "https://energy.gov/other", title: "Energy savings", source_url: "https://research.example/energy-savings", observed_at: "2026-05-01" }
    ]
  });
  return fixtureRoot;
};

describe("recorded cadence chain replay (criterion 7)", () => {
  test("the recorded proposal commits through the real engine and real ledger consumers", () => {
    const fixtureRoot = buildFixture();
    const proposal = loadRecordedProposal(fixtureRoot);
    const proposalPath = join(CONTROL(fixtureRoot), "drip-proposal.json");
    writeJson(proposalPath, proposal);

    const apply = runEngine(fixtureRoot, ["--apply"]);
    expect(apply.exitCode, apply.output).toBe(0);

    const ledger = readJson<{
      update_cycles: { cycle_id: string; opened_at: string; sites: { site_id: string; suggestions_sha256: string; ideas: { idea: { kind: string; candidate_urls?: string[] }; outcome: { status: string } }[] }[] }[];
      drip_history: { site_id: string; artifact_path: string; suggested_at?: string }[] | null;
      sites: { site_id: string; drip_state: string; drip_last_run_ts: string | null }[];
    }>(join(CONTROL(fixtureRoot), "ledger.json"));

    expect(ledger.update_cycles.length, "the recorded run must commit exactly one cycle").toBe(1);
    const cycle = ledger.update_cycles[0];
    const sites = (proposal.sites as { site_id: string; output_mode: string }[]).filter((site) => site.output_mode === "full" && site.site_id !== "site-9");
    expect(cycle.sites.map((site) => site.site_id).sort()).toEqual(sites.map((site) => site.site_id).sort());

    // The recorded fit is consumed: every committed swap candidate equals
    // the recorded proposal's candidate set for that site and idea.
    const proposalBySite = new Map(
      (proposal.sites as { site_id: string; dilutor_refreshes?: { idea_id: string; candidates: { url: string }[] }[] }[]).map((site) => [site.site_id, site])
    );
    for (const member of cycle.sites) {
      const recorded = proposalBySite.get(member.site_id);
      expect(recorded, `cycle member ${member.site_id} missing from recorded proposal`).toBeDefined();
      const recordedCandidates = new Map((recorded!.dilutor_refreshes ?? []).map((idea) => [idea.idea_id, idea.candidates.map((candidate) => candidate.url)]));
      for (const entry of member.ideas) {
        if (entry.idea.kind !== "dilutor_refresh") continue;
        const expected = recordedCandidates.get((entry.idea as { idea_id: string }).idea_id);
        expect(expected, `cycle idea ${(entry.idea as { idea_id: string }).idea_id} absent from recorded proposal`).toBeDefined();
        expect(entry.idea.candidate_urls).toEqual(expected);
      }
      // suggestions_sha256 binds the recorded site entry.
      const expectedHash = sha256(stableJsonForHash(proposalBySite.get(member.site_id) as never));
      expect(member.suggestions_sha256).toBe(expectedHash);
    }

    // The handed-off site's suggestion identities land in drip_history.
    const history = ledger.drip_history ?? [];
    expect(history.some((entry) => entry.site_id === "site-9" && entry.artifact_path.endsWith("drip-proposal.json")), "handed-off drip_history entry").toBe(true);

    // Live cycle members are stamped; handed-off is not.
    for (const member of cycle.sites) {
      const site = ledger.sites.find((candidate) => candidate.site_id === member.site_id);
      expect(site?.drip_state).toBe("active");
      expect(site?.drip_last_run_ts).toBe(FIXED_NOW);
    }

    // Audit log: proposal hash and citation source provenance, no curation dates.
    const logPath = join(CONTROL(fixtureRoot), "drip-cadence.log.jsonl");
    const entry = JSON.parse(readFileSync(logPath, "utf8").trim()) as Record<string, unknown>;
    expect(entry.proposal_sha256).toBe(hashFile(proposalPath));
    expect(JSON.stringify(entry)).not.toContain("last_curated_at");
  });

  test("a recorded proposal whose binding does not match the fixture fails by name", () => {
    const fixtureRoot = buildFixture();
    const proposal = { ...loadRecordedProposal(fixtureRoot), input_binding: { config_hash: "0".repeat(64), ledger_updated_at: "2000-01-01T00:00:00Z" } };
    writeJson(join(CONTROL(fixtureRoot), "drip-proposal.json"), proposal);
    const run = runEngine(fixtureRoot, ["--apply"]);
    expect(run.exitCode, run.output).not.toBe(0);
    expect(run.output).toContain("PROPOSAL_BINDING_MISMATCH");
  });
});
