# Brief 5: transition fixtures

## 1. Goal

Prove the one-time migration from the old merge updater to the new snapshot script. Covers plan D9 and checklist step 4.

## 2. Numbered acceptance criteria

1. Single-skill consumer from framework commit 5234db4668636cd438d31e14199d17a2cd65e601: start the old process from the old checkout, halt it after its merge (MERGE_HEAD present), then complete with the new script through the abort exception. Owned matches release, one new snapshot commit, inventory outside owned unchanged.
2. Five-skill consumer from framework commit fe45d4f0798d447d30f6fa5098c018f02c595d56: start the old process from the old checkout, complete through its forward, then a following `run-delta-scan.ts` invocation exits non-zero and leaves the tree unchanged.
3. Neither fixture imports `RUNNER_PATH` from fixture-harness for the old-process spawn; the new script path is resolved separately. Grep proves it.
4. `bun run test:factory-update` passes both files plus all prior briefs and writes the tmpdir log.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (inventory and assert helpers only; do not use its `RUNNER_PATH` for old spawns)
- `.claude/skills/admin-factory-update/test/lifecycle-clean.fixtures.ts` (assertion pattern to copy)
- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` at base 5234db466 (old forward behavior; read via `git show 5234db466:...`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: brief-3 setup plus assert flow, with old checkout materialized under tmpdir. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

New files under `.claude/skills/admin-factory-update/test/`:

- `transition-single.fixtures.ts`: materialize old framework at 5234db466 into tmpdir (git worktree or clone of the local repo at that rev, no network); build a scratch consumer from it; run the old runner from the old checkout path so it pauses with MERGE_HEAD; then run the new runner from the live checkout path with the same release; assert abort exception applied (merge gone), owned matches release, marker rewritten, commit count plus one, outside-owned inventory unchanged.
- `transition-five.fixtures.ts`: same with fe45d4f07; drive through the old forward path; after the new script completes, invoke the old checkout's `run-delta-scan.ts` (or its absence) and assert non-zero exit plus zero tree change.

Interfaces: old-spawn path = `<tmpdir>/old-framework/.claude/skills/admin-factory-update/scripts/run-factory-update.ts` invoked with `bun` and cwd = consumer dir; new-runner path = live checkout absolute path resolved in the fixture file itself (e.g. `new URL("../scripts/run-factory-update.ts", import.meta.url).pathname`), never imported as `RUNNER_PATH` from the harness. New runner exits 0 done, 2 stopped, 1 error. Assert state (owned match, commits, inventory), not messages.

## 5. Do-not, reasons and exceptions

- Do not import `RUNNER_PATH` from fixture-harness in these two files. Reason: plan C5 forbids reusing it for the old process; review greps for it. Exception: none.
- Do not edit the runner, harness, run-fixtures, prior fixtures, package keys, docs, or forwards. Reason: owned elsewhere. Exception: none.
- Do not fetch over the network; old checkouts come from the local git object store. Reason: hermetic fixtures. Exception: none.
- Do not create `test/replay-consumer.ts`. Reason: reserved to update-replay-harness. Exception: none.
- Do not change locked scope or interfaces; return a mismatch with evidence to the plan author instead of changing scope or an interface. Reason: briefs are contracts. Exception: a revised brief from B authorizing that change.
- Restated: two fixture files proving old-to-new migration with separate path resolution; harness gaps are mismatches unless B revises the brief.

## 6. Ordered steps

1. Read harness asserts, one lifecycle fixture, and the old forward at base (criteria 1-3).
2. Write `transition-single.fixtures.ts`, run directly until green (criteria 1, 3). Verify MERGE_HEAD exists before the new run and is gone after.
3. Write `transition-five.fixtures.ts`, run directly until green (criteria 2, 3). Verify the trailing delta-scan call fails without tree change.
4. Grep both files for `RUNNER_PATH` to prove absence (criterion 3).
5. Run `bun run test:factory-update` and confirm the tmpdir log (criterion 4).

Advisory size: 2 files, under 10 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=5234db4668636cd438d31e14199d17a2cd65e601 bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted checks: `bun .claude/skills/admin-factory-update/test/transition-<name>.fixtures.ts` per file, `grep -n RUNNER_PATH` on both, then `bun run test:factory-update`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted per-file runs, grep output, suite run, and log path.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
