# Brief U3: update-replay script core (setup, first build, checkpoints)

## 1. Goal

Create `.claude/workflow/scripts/run-satellite-update-replay.ts` with CLI, consumer setup, offline-seam wiring, first build, checkpoint infrastructure, peer-preservation checks, receipt skeleton with `gate_authorization`, and stage resume (plan D1-D5, D9, D11; AC1-AC3, AC10 skeleton). Later units extend this file following its stage pattern.

## 2. Numbered acceptance criteria

- C1: CLI parses `--evidence-dir` (default `.temp/satellite-update-replay/<revision>`, revision = committed HEAD), `--hosting-config`, `--hosting-label`, `--hostname` (stored for U5; offline stages run without them), `--from-stage <name>` (resume; unknown name exits non-zero naming AC10). `--help` prints usage.
- C2: Setup stage: `createReplayConsumer(evidenceDir)`; apply `consumer.env` onto `process.env` (deleting `ANTHROPIC_API_KEY`/`BUN_OPTIONS` defensively, mirroring the reference run script); one `installOfflineCloudflare` (zone per fixture site, one Worker per site with no deployment, 200 liveness per hostname); seam `bin_dir` first on PATH in `process.env`; script-spawn env carries `BUN_OPTIONS = <trap_preload_flag> --preload=<seam.preload_path>`; every worker session goes through `launchSkillSession`. No `ANTHROPIC_API_KEY` in any env.
- C3: Seed stage: `seedFixtureNetwork(consumer, transformedConfig)` with every site domain mode `existing` (fixture default is `new`); first-build stage runs satellite-network-v2 entry-to-`live` for every site (adoption via `adoptExistingZone`, snapshot per site, no cycle entry closed), driven exactly like the reference run script drives its phases (sessions via `launchSkillSession`, scripts via the BUN_OPTIONS-carrying runner, entry via `enter-blueprint.ts` as receipts say).
- C4: Checkpoint infrastructure: `Checkpoint` written before/after the first build (and usable by later stages): `{label, intended_sites, sites: [{site_id, tree_hash (site root excluding `09-maintenance/`), maintenance (relpath->sha256 under `09-maintenance/`), ledger_entry_sha256, cycle_entry}]}`. `intended_sites` read before the operation starts. Peer check: out-of-set sites byte-identical outside `09-maintenance/`, maintenance unchanged, ledger entry unchanged; cadence check allows only the AC3 cadence fields/files plus one new `update_cycles` entry.
- C5: After first build reaches live: one `launchSkillSession` running `/admin-satellite-mark-handoff <network_id> site-4`; assert site-4 has no cycle entry and no write outside `09-maintenance/`.
- C6: End-of-run assertions (also run after later stages): `readTrapHits` empty and `readOfflineCalls` with no unmatched request; either failing exits non-zero naming AC1. Any failed check anywhere exits non-zero naming its criterion (AC1..AC11).
- C7: Receipt skeleton `{gate_authorization: {kind: 'operator_launched_test_run', started_at, revision}, criteria: [{criterion, evidence}]}` written to the evidence dir; each stage appends its rows (later units fill AC4-AC9).
- C8: A `bun:test` file proving the checkpoint compare red-then-green: cadence-allowed diff passes; out-of-set byte change fails; maintenance change fails; ledger-entry change fails. `bun run hooks:typecheck` passes on the script.

## 3. Read-first list

- `issues/open/satellite-update-loop/update-replay/plan.md` (D1-D5, D9, D11, N1-N4) and `design.md` (Checkpoint, seam, reuse)
- Pattern to copy: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay/.claude/workflow/scripts/run-satellite-live-replay.ts` (process.env application ~240-247, bun-script runner with preload flag ~197-230, session launches, evidence layout) — read-only
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `TraceReceipt`)
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (seam API)
- `.claude/skills/_shared/libraries/tree-hash.ts`, `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`affectedSites`, `CycleSite`), `scripts/satellite-ledger.ts` (reads)
- `.claude/workflow/scripts/enter-blueprint.ts` (CLI), approve/reject `resolve-gate.ts` CLIs (invoked by later units; design the runner for them now)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- New: `.claude/workflow/scripts/run-satellite-update-replay.ts` -> C1-C7
- New: `.claude/workflow/scripts/run-satellite-update-replay.test.ts` (checkpoint-compare tests; pure helpers imported from the script) -> C8
- Chunks that must land first: none. Paths owned: these two files only.
- Landed consumer bindings (live-replay, unmerged; import path `./lib/satellite-replay-consumer`, NOT present in this worktree until B merges main): `ReplayConsumer {root, revision, env, trap_log_path, trap_preload_flag, tracked_bytes}`, `scriptEnv(consumer)` (env + trap-only BUN_OPTIONS), `createReplayConsumer(evidenceDir, options?)`, `seedFixtureNetwork(consumer, config?, options?)`, `readTrapHits(consumer)`. Read-only reference: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay/.claude/workflow/scripts/lib/satellite-replay-consumer.ts`. For local typecheck only, temp-copy that file into `./lib/`, verify, then DELETE it before committing (the committed tree must not contain it; `git status` must not show it).
- Mandated stage pattern (U4/U5 conform to it): `STAGES: Array<{name: string, run(ctx): Promise<void>}>`; `ctx = {consumer, seam, evidenceDir, receipt, networkId, configPath}`; helpers `checkpoint(label, intendedSites)`, `compareCheckpoints(before, after, kind)`, `runBun(args, opts)` (BUN_OPTIONS trap+seam), `runScript(relativeBunPath, args)` for gate/ledger scripts, `fail(criterion, detail)` (records + throws an error naming the criterion; main catches, writes receipt, exits 1).

## 5. Do-not, reasons and exceptions

- Do not copy the consumer module into the committed tree: D2 forbids it and the merge supplies it. Exception: temp-copy for local verification only, deleted before commit.
- Do not write any checkpoint, gate result, envelope, purchase log or ledger entry from the script: AC2 forbids it; all writes go through sessions/scripts. Exception: none.
- Do not implement cycle/reject/reconcile/live stages: U4/U5 own them; land the pattern they extend. Exception: none.
- Do not weaken peer-check equality (hashes, not mtimes/sizes): AC3 needs byte-identity. Exception: none.
- Do not touch fixtures, spec, package.json, runbook: U1/U2 own them. Exception: none.
- Restated: consumer module stays unmerged-reference-only (temp-copy deleted pre-commit); the script never writes producer artifacts; later stages belong to later units via the mandated pattern; peer checks are hash-based; sibling units' paths are out.

## 6. Ordered steps

1. Read the reference run script's env/runner/launch flow; design CLI + ctx + stage registry + helpers (C1 C2 C7). Advisory size: ~2 files, under 24 turns; beyond that return a mismatch with evidence.
2. Implement setup + seed + first-build stages + checkpoint/compare + peer checks + handoff-marking + end assertions (C2 C3 C4 C5 C6). Run `bun install` in the worktree before any test.
3. Write the checkpoint-compare test first against a stub (red), then green (C8). Targeted check: `bun test ./<relative path>` (the `./` prefix is required).
4. Temp-copy the consumer module, run `bun run hooks:typecheck`, delete the temp copy, verify `git status` shows only the two owned files (C8).
5. Run the section-7 command.

## 7. Commands

```bash
export AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when C1-C8 hold with pasted red/green test runs, typecheck output, the section-7 result, and `git status` proving no temp copy remains. The full replay run is B's post-merge job; record it plus any stage that could not be smoke-tested as unverified.

Changed files and reasons:
- `.claude/workflow/scripts/run-satellite-update-replay.ts` (new, 1663 lines): CLI (C1), consumer + offline seam + bun shim wiring (C2), transformed fixture seed (C3, all domains mode=existing), checkpoint/compareCheckpoints with the cadence allowlist (C4), first build through the real approve script then dev-cf-domain-purchase + dev-cf-pages-deploy lanes to live (C5), admin-satellite-mark-handoff on site-4 (C6), receipt with gate_authorization + criteria rows, ReplayFailure names the AC + exit non-zero (C7), --from-stage resume via persisted run-state.json (AC10, unknown stage exits 1 naming AC10). Commit ee2ff653a28d6c9a4a30bc20977d228011435fa3.
- `.claude/workflow/scripts/run-satellite-update-replay.test.ts` (new): C8 fixture tests for compareCheckpoints (cadence allowed diff, non-drip ledger change, missing cycle entry, peer byte/maintenance/ledger diffs, clean pass).
Tests run: `bun test .claude/workflow/scripts/run-satellite-update-replay.test.ts` - red under stubbed compareCheckpoints (6 fail), green after restore (8 pass, 0 fail). `bun run hooks:typecheck` clean with the temp lib copy. `bun .claude/workflow/scripts/run-satellite-update-replay.ts --help` prints usage; `--from-stage bogus-stage` exits 1 naming AC10. Section 7: `bun run hooks:parity` 17 pass / 0 fail; `bun run contracts:verify` ok (pre-existing warnings only). `git status` clean; no temp copy committed.
Key decisions: D1 stage order setup/seed/first-build/mark-handoff/final-checks (cycle stages appended by U4/U5). D2 first build approves the human gate via resolve-gate.ts directly then runs purchase + deploy as session lanes (no spend caps; every domain is mode existing). D3 session-spawned bun reaches the seam via a bun shim in seam.bin_dir (BUN_OPTIONS cannot go in session env - the claude CLI is bun-compiled); chmod 0755 per fixture-shim lesson. D4 checkpoint() writes <label>.json plus a <label>.detail.json sidecar (ledger entries, containing cycle id, cycle list) so compares survive a --from-stage resume; loadCheckpointRun provided for U4/U5. D5 cycle_entry = entry in the newest cycle containing the site. D9: run-state.json (consumer, network_id, config_path, seam_root, hosting) persists resume state; receipt criteria rows dedupe on resume.
Residual: AC1/AC3 + AC10 evidence are receipts/checkpoints only until the full replay runs (B's post-merge job); AC4-AC9 receipts need U4/U5. Session-lane drive is live-replay's pattern verbatim (chunked pool launches, capture watch, lease release, seeded gate dispatch records).
