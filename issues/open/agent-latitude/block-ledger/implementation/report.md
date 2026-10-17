# Implementation report: block-ledger

Base: AKROGON_BASE 4eb9edec6 (origin/main unchanged through the pass, no refresh moved the branch). Committed head: 35dc87c36.
Mode: subagents. W1 = U1. W2 = U2 + U3, in parallel worktrees, landed by cherry-pick.

## Commits
- f7486a512 planned red tests (plan.synthesis).
- d0b4662f4 U1 writer and marker. A added the `Test-Change` trailer on landing, because `tests/harness/spec-sandbox-preload.ts` matches the test-file rule.
- 030504f80 A's fixture correction in `block-ledger.test.ts` (C3). See Mismatches.
- 774bfc1c7 U3 contracts-verify lines.
- 30a905325 U2 hook block sites.
- 35dc87c36 A's fixture fix in `run-with-root-state-guard.test.ts`. See Repairs.

## Changed files and reasons
- `.claude/hooks/infrastructure/block-ledger.ts` (new): the one writer (D1). It resolves the git common dir once per root, appends `{ts, ...entry, test_run}`, and never throws.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: `TAMDOMA_TEST_RUN ??= 'bun-test'` (D9).
- `.claude/hooks/infrastructure/hook-logger.ts`: `exitBlock(record, message?)` appends before exiting 2 and prints `[tamdoma][ERROR][block-ledger-write-failed] path=… error=…` on failure (D3, D5). `blockLine` builds the untruncated diagnostic.
- `.claude/hooks/types/index.ts` and `enforcement/engine.ts`: `EnforcementResult.blockedBy` (D6).
- `.claude/hooks/infrastructure/session-lease.ts`: the `AdmissionOutcome` block arm carries rule, code, file and diagnostic.
- `.claude/hooks/pretool/pretool-skill.ts`, `pretool-read.ts`, `pretool-bash-lease.ts` and `.claude/hooks/index.ts`: every refusal passes its record (D4). The effort-guard and host-version blocks build their decision record once, append it unchanged and point to it (D10).
- `.claude/workflow/scripts/contracts-verify.ts`: `runCli` takes `--root`, and appends one line per finding with kind, file and HEAD sha before every exit (D8). `verifyContracts` returns the same report and writes nothing.
- `.claude/hooks/AREA.md`: one line for `block-ledger.ts` (34 lines).
- `.claude/hooks/tests/block-ledger.test.ts`: C3 fixture correction (A, `Test-Change`).
- `.claude/hooks/tests/run-with-root-state-guard.test.ts`: the fixture copies `block-ledger.ts` (A, `Test-Change`).

## Done-criteria → evidence
All on lane head 30a905325 or later. `check block-ledger: 0 …/implementation/check-block-ledger-1792159530080-1749502.log` gives 8 pass. Red at base: `check-block-ledger-1792158871328-1621693.log` (6 fail, 2 negative guards pass), as recorded in `plan.md`.
1. C1 (worktree and registered checkout, one file, allowed call appends nothing): `block-ledger.test.ts` C1/C2 and C1 cases, green.
2. C2 (outside-engine and empty-message blocks): the log-collision and bash-lease cases, green.
3. C3 (one line per finding, none on a clean run): both contracts-verify cases, green. Also `check u3-lane-ledger: 0 …/check-u3-lane-ledger-1792159443665-1694790.log`.
4. C4 (write failure still refuses and names the path and `EISDIR`): green.
5. C5 (marker): (a) the `label-x`/`bun-test` case is green. (b) The suite proof in a disposable clone, on 35dc87c36: `check suite-marker: 0 …/check-suite-marker-1792159672937-1805088.log`. selftest exit 0, 3741 pass, 0 fail. The ledger is inside the clone, with 2 lines and 0 unmarked. Wall 35s.
6. C6 (effort guard points to its unchanged record): green.

D7 grep (U2): the only `process.exit(2)` sites are `hook-logger.ts` `exitBlock` and `scripts/validate-handoff.ts`. There is no `permissionDecision: deny` and no `decision: block` emitter.

## Other commands
- `check typecheck: 0 …/check-typecheck-1792159532539-1749882.log` (30a905325).
- `check regress: 0 …/check-regress-1792159535457-1750112.log`: pretool-skill, contracts-verify, engine and pretool-bash-lease test files (30a905325).
- `check root-state-guard: 0 …/check-root-state-guard-1792159629201-1803189.log`.
- `akrogon verify` on 35dc87c36: `verify cheap: 0 …/check-cheap-1792159708405-1848535.log`, `verify leaf 35dc87c36…: green`. Wall 29s.

## Mismatches
- U3: the planned C3 fixture skill (`name` and `model` only) trips no contracts-verify check, so no finding named `test-bad` (`check-u3-ledger-1792159378966-1684022.log`). A added `disable-model-invocation: true`, a removed key that `collectSkillFrontmatterFindings` reports. That gives plan C3 its "one bad SKILL.md frontmatter". The assertion is unchanged (030504f80, `Test-Change`).

## Repairs
- The first C5(b) run was falsely green. `git clone --local` failed with `Invalid cross-device link`, and the command then read the registered repo's ledger (`check-suite-marker-1792159544517-1752050.log`). A corrected the command (`--no-hardlinks`, `set -e`, and a check that the ledger is inside the clone) and noted the correction in `plan.md`.
- The corrected run exposed a real failure caused by this diff: `run-with-root-state-guard.test.ts` "destructive child fails both guarded public package entry points" failed with `Cannot find module './block-ledger'`, because its fixture copies `hook-logger.ts` without the new import (`check-suite-marker-1792159596456-1753633.log`). Fixed in 35dc87c36. Recorded in `plan.md` notes as U2's existing-test ownership. The suite is green afterwards.

## Known limitations
- Hooks run with a non-git root (most existing hook tests use temp dirs) print `block-ledger-write-failed` on stderr when they block, as D2 intends. The refusal is unchanged.
- `session` and `attempt` are null at the `index.ts` top-level catch and at manual invocation, where no parsed stdin is in scope. `skill` is null at the `pretool-skill.ts` main catch.
- singular-reference findings are plain paths with no `': '`, so their `file` is null under the D8 rule.
- U2 saw `skill-invocation-guard.test.ts` "invalid argument-kind" fail only in one 5-file combined run, and it failed the same way at d0b4662f4. It passes alone and in the full selftest (0 fail). It is not in any `checks` command.

## Unverified criteria
None.
