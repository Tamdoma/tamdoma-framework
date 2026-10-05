# Review A: slice-boundary-anchors

Base: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`
Reviewed head: `fd55f19fac4ee2852b32ae0914a676b94c3eda78` (1 commit, `+55/−6`, one file: `.claude/hooks/tests/orchestrator-wrapper.test.ts`)

## Plan conformity

- D1 ✓ `checkProducerOutputPathEntry(producer): void` holds all five asserts; live test and all four counterexamples call the identical function.
- D2 ✓ frontmatter extraction `slice(0, indexOf('\n---', 4))` preserved verbatim.
- D3 ✓ `captureThrownMessage` + `includes(substring)`; distinct substrings per diagnostic; `''` return fails the match, so a silent non-throw cannot green.
- D4 ✓ both anchors searched independently, order asserted; messages match plan.
- D5 ✓ counterexamples are mutated copies of the live file; each mutation verified before the guard runs (`!dropped.includes`, index ordering, `injected.includes`).
- D6/D7 ✓ four variants in one added test; original test name kept; `cutInputEntry` is a reasonable shared cutter — its `indexOf` boundary failures make the mutation-verification asserts go red, not vacuous.
- D8 ✓ checks run; no extra suite requirements added.

## Verification evidence (seat-run)

- `bun -e` reproduction of the old expressions on the moved copy: `{"start":1982,"end":1907,"sliceLength":0,"injectedContainsPathClass":true,"oldCheckPasses":true}` — vacuous pass confirmed independently.
- `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts`: 8 pass / 0 fail / 66 expects (baseline 7 / 43).
- `bun run hooks:selftest`: 2173 pass / 0 fail, 144 files, 114 s.
- `bun run hooks:parity` exit 0 (17 pass); `bun run contracts:verify` exit 0 (`contracts: ok`, pre-existing warnings only).
- `Test-Change` trailer present on the head commit, naming the file, brief source, and "no existing expectation changed" — accurate: the only removed lines are the six-line body of the kept-name path_class test.

## Findings

### Fix

None.

### Nits

**N1. `moved` counterexample duplicates `business_name` and dedents the relocated key.** The variant prepends `businessNameEntry` into `injected` without first removing the original entry, producing two `- key: business_name` occurrences (verified live: count = 2), and the prepended copy lacks its 4-space indent while `output_path` lands at column 0. Under today's checker — independent `indexOf` per plan D4 — the first occurrence still precedes `output_path`, so the order diagnostic fires on the intended signal and no consequence exists today. Deferred because the defect only activates under a hypothetical checker that searches the end anchor starting from `outputPathStart`, where the second `business_name` occurrence could mask an order violation. Would promote to a Fix if a future change makes the end-anchor search position-dependent; the one-line repair is building `moved` from `dropped` (which removes the original entry) instead of `injected`.

### Operator actions

None.

## Docs

Diff touches one test file only; no `AREA.md` or doc page in the diff describes this test. No documented behavior changed.

## Verdict

**nits**

## Re-check — 2026-10-05 (post check.fix)

Repair diff from prior reviewed head `fd55f19fa` to current head `fd55f19fa`: none. The check.fix repair was environmental (`bun install` in the worktree; missing root `node_modules` broke `typescript` resolution inside the emdash cold-install scratch). Evidence reviewed in `implementation/report.md` (check.fix section) and `implementation/check-fix-evidence/`: base `framework:verify` at `852bf22ef` exit 0 (1813 s), lane rerun exit 0 (1850 s). No code changed, so earlier findings hold: no Fixes, N1 stays a Nit. Verdict unchanged: **nits**.

## Re-check 2 — 2026-10-05 (post second check.fix, rebased head)

Current head `ea53dcc0fc273615213ff3f96ba9dc62af6436c8` on base `84c8c7be4928e11665545f9fa03e5a471e362ca1`. `git range-diff` shows the leaf commit identical (`=`) to previously reviewed `fd55f19fa`; the `Test-Change` trailer survived the rebase. B's second merge attempt's `framework:verify` exit 1 was a lost terminal result (truncated log, no failure recorded); A's check.fix supplied a completed green run at this head: `framework:verify` exit 0, `Done in 1850.23s`, log at `implementation/check-fix-evidence/framework-verify-leaf-rebased.raw`, plus `test:integrations` standalone 276 pass / 0 fail. No code changed, findings and verdict hold: **nits**, N1 unchanged.
