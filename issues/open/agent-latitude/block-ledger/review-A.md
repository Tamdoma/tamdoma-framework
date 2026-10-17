# Review A: block-ledger

Base: 4eb9edec6 (AKROGON_BASE). Reviewed head: 35dc87c36.
Verdict: nits

## Scope reviewed
The whole diff `4eb9edec6..35dc87c36`: `block-ledger.ts`, `hook-logger.ts`, `index.ts`, `pretool-read.ts`, `pretool-bash-lease.ts`, `pretool-skill.ts`, `session-lease.ts`, `enforcement/engine.ts`, `types/index.ts`, `contracts-verify.ts`, `AREA.md`, the test preload, `block-ledger.test.ts` and `run-with-root-state-guard.test.ts`. I checked it against plan D1 to D10 and the Implementation notes, brief done-criteria 1 to 6, and the design's exclusions and ledger interface.

## Verification evidence
- `akrogon verify` on 35dc87c36: `verify cheap: 0 …/implementation/check-cheap-1792159708405-1848535.log`, `verify leaf 35dc87c36…: green`.
- The criterion tests ran on 30a905325, which is after the last change to `block-ledger.test.ts` (030504f80) and every product file: `check block-ledger: 0 …/check-block-ledger-1792159530080-1749502.log` (8 pass). 35dc87c36 changes only `run-with-root-state-guard.test.ts`, which is not an input of that proof.
- Red at base for the new behavior: `check-block-ledger-1792158871328-1621693.log` (6 fail, plus 2 negative guards that pass).
- C5(b) suite proof on 35dc87c36: `check suite-marker: 0 …/check-suite-marker-1792159672937-1805088.log`. selftest exit 0, 3741 pass, 0 fail, and the clone's ledger has 2 lines, 0 unmarked. The earlier falsely green run (clone failed, read the real ledger) was caught and corrected in `plan.md` notes. The corrected command refuses a ledger path outside the clone.
- D7, other refusal paths: a broader search than the worker's (`decision: 'block'` without quoted keys, `'deny'`, `continue: false`, `process.exit(<non 0/1>)`) across `.claude/hooks` outside tests finds only `exitBlock`, `scripts/validate-handoff.ts` (a script usage error) and in-process `AdmissionOutcome` literals. The hooks registered in `.claude/settings.json` (UserPromptSubmit, PreToolUse, PostToolUse, SubagentStop, PostToolUseFailure) have no other refusal path.
- Engine `blockedBy`: `mergeRuleResult` and `blockRuleFailure` are the only places that set `allowed = false`, and `runEnforcement` records `rule.id` after both.
- Allowed calls go through `exitAllow` and never reach the writer (criterion 1 negative case green).
- The registered repo's ledger (`/home/ivan/Work/infra/tamdoma/framework/.git/tamdoma-blocks.jsonl`) holds 2 lines, both `test_run: "bun-test"`, from a hook test that runs `pretool-skill.ts` against the source root. That meets criterion 5.

## Docs
- `.claude/hooks/AREA.md`: all 14 named `.claude/` paths exist, it is 34 lines, and it has exactly Commands, Key files, Non-obvious patterns and See also. The new line is accurate.
- No other doc describes `exitBlock` or refusal output. No documented behavior changed.

## Test changes
- 030504f80 `block-ledger.test.ts`: the C3 fixture skill gains `disable-model-invocation: true`. Cited real output: the worker run showed no finding naming `test-bad`. The planned assertion is unchanged, and the change makes the fixture match plan C3 ("one bad SKILL.md frontmatter").
- d0b4662f4 `tests/harness/spec-sandbox-preload.ts`: harness line for D9. No expectation changed.
- 35dc87c36 `run-with-root-state-guard.test.ts`: the fixture's copied dependency list gains `block-ledger.ts`, because `hook-logger.ts` now imports it. Cited real output: `Cannot find module './block-ledger'`. No assertion changed.

## Fixes
None.

## Nits
- N1. The effort-guard ledger pointer names `<worktree>/.spec/…/effort-guard-decisions.jsonl` when the block happens in a leaf worktree, and worktree cleanup deletes that file, so the pointer can dangle after cleanup. This is deferred because the design keeps the record where it is and asks only for a pointer to it (D10, brief "stays as it is"). It would become a Fix if pilot-trials shows it must resolve guard pointers after cleanup.
- N2. Hook tests that run hooks against the source root write marked lines into the real shared ledger (2 seen). Criterion 5 allows marked lines, and consumers filter on `test_run`. It would become a Fix if pilot-trials counts lines without filtering `test_run`.
