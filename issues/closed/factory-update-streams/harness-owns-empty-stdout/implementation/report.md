# Implementation report: harness-owns-empty-stdout

## Refresh record

- Refresh at implement start: prior base `b111a972c6446c67f19afe3f5b95b7053714d0fa`, new base `1ff8da8f28fdd653648576d221fcc6b6fc4bba21`; prior head `3ff464f767` (amended test commit on the old base), new head `eb8ae379d3a1ca84855d95cc2aeb00d146f20c32` after rebase. No conflicts.

## Plan execution form

Config `implement: subagents`. Plan wave 1 holds three units, so the run is delegated: one wave of three workers, each in a detached worktree at `/home/ivan/.akrogon/worktrees/framework/harness-owns-empty-stdout-u{1,2,3}` created at `eb8ae379d3`.

- U1 `harness-check` — worker terminal t4hh, brief `implementation/brief-1.md`.
- U2 `fixture-copy-deletions` — worker terminal t4hj, brief `implementation/brief-2.md`.
- U3 `stderr-derivation-edits` — worker terminal t4hk, brief `implementation/brief-3.md`.

## Worker returns

All three workers returned Done in one wave; A verified each diff before cherry-picking.

### U1 (t4hh, commit 7d6e890703 → lane 69d72fe64e)

spawnRunner throws `runner <script> wrote stdout on non-zero exit (<code>): <slice>` after the spawn-failure throw, before the return. Silent non-zero and exit-0-with-stdout runs return untouched; signature and RunResult unchanged. Its isolated proof run: `check u1-harness-proof: 1` with 7 pass / 3 fail — the 3 fails are the scan tests over files owned by U2/U3, red by design in isolation, exactly as the plan's atomic-merge note predicted. Red-before evidence: `check u1-red-evidence: 1 implementation/check-u1-red-evidence-1795905407948-2742360.log` — positive contract test red with the check absent, green after.

### U2 (t4hj, commit 7e996ed413 → lane b6bf3ace54)

All `.stdout !== ""` copies deleted across the five files: 27 deletions, nothing added, no comment became false (the comments describe the runner stream contract itself, still true, now harness-owned). Count note: the plan and design said eight copies; the sites are nine — release-runner holds five, so the enumeration totals nine. The worker caught the mismatch and followed the enumeration, which covers every grep hit; the criterion ("no fixture keeps its own check") is satisfied in substance and the scan test is green. Evidence: grep empty, `check run: 1 implementation/check-run-1795905487470-2753965.log` (exit-1 grep = no matches).

### U3 (t4hk, commit 31d8837322 → lane 9bf2058c61)

root-lock case N reads `result.stderr` alone (the `combined` variable is gone); replay-consumer lines 480/483 read `run.stderr` alone. haltNote line 391, the catch fallback and everything else byte-identical. Evidence: both grep scans empty, exit 1 = no matches.

## Commands and proof

### Criterion 1 proof — harness proof test

- Command: `akrogon run-check --name harness-proof-final -- bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts`
- Result: `check harness-proof-final: 0 implementation/check-harness-proof-final-1795906049977-3127424.log` — 10 pass, 0 fail, on lane head c03f3ee0ce (pre-rebase; tree-identical content carried by the later rebase). All three spawnRunner contract tests green, all scan tests green.
- Note: the first invocation of this command twice in this pass timed out at the pi tool timeout with zero output; the immediate rerun completed in ~9s both times. Recorded as an environment flake of the run-check startup, not test inconsistency — the test results themselves are stable across runs (same reds at planning, same greens after).

### Criteria 2+3 proof — fixture suite

- First run RED: `check factory-update-suite: 1 implementation/check-factory-update-suite-1795906154632-3231093.log` — 64 passed, 1 failed: marker-atomicity.fixtures.ts, harness throwing `runner ... wrote stdout on non-zero exit (1): bun install v1.4.5` at line 186. This is the design's open question answered: a non-zero path still wrote stdout — `runInstall` forwarded successful install output to stdout, stranded when the planted .git/index.lock made the later `git add` fail. Root fix in `run-factory-update.ts`: both captured install streams now go to stderr on the success path (commit 8405b7371a), plus the coupled F6 legacy-construction string follow in install-scripts.fixtures.ts (commit eca25fc4e4 head-side fae9deebd7 pre-rebase). Plan correction recorded in plan.md `## Implementation notes` 2026-11-28.
- Second run GREEN: `check factory-update-suite-2: 0 implementation/check-factory-update-suite-2-1795906515735-3472171.log` — 65 passed, 0 skipped, 0 failed. Wall time for the suite: roughly 6 minutes (22:47 → 22:53 log timestamps).
- This green also proves criterion 2's behavioral half: root-lock case N reads stderr alone and passed inside the suite.

### Refresh record (final)

- Implement-end refresh rebased the lane onto `96b27eb4e465c744abfa0adac80efd22a7c3ff88`; base delta since the proofs is `issues/config.yaml` + one leaf readiness file only — no proof input (fixture, harness, updater, config the tests read) changed, so green proofs stand. Head: `eca25fc4e4e1038ef6dfa5d447a1b96908324e62`.

### akrogon verify

- First two attempts RED before execution, no cause in the leaf's diff: `error: Refusing .env write at .../verify-<id>/.env: missing declared names in /home/ivan/Work/infra/tamdoma/framework/.env: CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN`. The repo-wide `env:` declaration landed mid-pass in `96b27eb4e4` for leaf r2-list-cursor while the main checkout's `.env` lacked the values. The operator populated the main checkout's `.env` during this pass (mtime 23:57), so no operator-blocker stop was needed.
- Final result: `verify leaf eca25fc4e4e1038ef6dfa5d447a1b96908324e62: green` — setup 0, cheap 0: `implementation/check-setup-1795906697083-3572551.log`, `implementation/check-cheap-1795906723489-3572551.log`. No merge_checks run: the land run owns those.

## Changed files and reasons

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — spawnRunner exported (test commit) + the empty-stdout throw (U1). Harness owns the failing-run stream contract.
- `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` — contract tests + scan tests (planning commit, red at planning).
- `consumer-path.fixtures.ts`, `install.fixtures.ts`, `install-scripts.fixtures.ts`, `release-runner.fixtures.ts`, `root-check.fixtures.ts` — nine per-fixture copies deleted (U2).
- `root-lock.fixtures.ts`, `replay-consumer.ts` — stderr-alone detail derivations (U3).
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — install output no longer reaches stdout on the success path (root fix for the defect the harness exposed).
- `install-scripts.fixtures.ts` — F6 legacy-construction replacement string follows the edited runner lines.

## Known limitations

- `run-with-genesis.ts`'s catch writes uncaught errors to both streams (plan D9 note): no fixture hits it, left as-is outside the leaf's scope.
- Concatenated-stream reads remain in `scale.fixtures.ts` (E2BIG absence check, design-kept), `marker-atomicity`/`recovery`/`history-read-retired-path` (thrown-error diagnostics, design-kept) and replay-consumer's `haltNote` (old-generation runner, design-kept). The lesson line stays active per design — no complete stop on every reachable path.
- The verify env blocker resolved mid-pass when the operator populated the main checkout's `.env`; no leaf action remained.

## Unverified criteria

- None: all three brief criteria verified green, `checks` cheap green inside `akrogon verify` on the committed head eca25fc4e4e1038ef6dfa5d447a1b96908324e62.
