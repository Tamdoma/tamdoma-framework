# Brief 3: lifecycle fixtures

## 1. Goal

Cover the happy-path and lifecycle fixtures for the snapshot updater. Covers plan D8 and checklist step 3 (first half).

## 2. Numbered acceptance criteria

1. Fixtures pass for: clean replace, no-op with zero commits, retired top-level path removed, retired path already deleted in HEAD skipped and listed as local edit, upstream-deleted file inside `.claude` removed, marker rewritten, local committed edit stops then `--overwrite` records the list, first adoption without marker.
2. Every fixture runs the updater from a scratch consumer without `node_modules`.
3. Every fixture asserts the protected inventory unchanged outside the owned set; successful runs additionally assert owned matches release and the expected commit count; the stop case asserts zero tree change before `--overwrite`.
4. `bun run test:factory-update` passes all files from this brief plus prior briefs and writes the tmpdir log.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (landed brief-2 helpers: pair builder, inventory, assertions, `runRunner`)
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (flags and exits only, do not edit)
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` (glob plus log behavior)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: one existing brief-2 assertion helper per check; one fixture file per case group with plain `throw new Error` failures. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

New files under `.claude/skills/admin-factory-update/test/` (names fixed):

- `lifecycle-clean.fixtures.ts`: clean replace plus marker rewrite. Setup: consumer at installed sha with marker, framework advances one owned file; run runner; assert owned matches release, marker equals new sha, one commit `framework: update to release <sha>`.
- `lifecycle-noop.fixtures.ts`: marker equals release and no edits; run; assert exit 0, zero new commits, tree unchanged.
- `lifecycle-retired.fixtures.ts`: retired top-level path removed; retired path already deleted in HEAD skipped and reported as local edit (stop exit 2, then `--overwrite` completes and lists it); upstream-deleted file inside `.claude` removed. Three cases in one file.
- `lifecycle-edits.fixtures.ts`: local committed edit stops with exit 2 and the seed-issue line, tree unchanged; rerun with `--overwrite` commits with the edit list in the body.
- `lifecycle-first-adoption.fixtures.ts`: consumer without marker; run; assert nothing retired removed, owned matches release, marker written, one commit.

Interfaces from brief 2 (use as-is): `runRunner(consumerDir, args)` returns exit code plus stdout plus stderr; inventory snapshot plus `assertInventoryUnchangedOutsideOwned`, `assertOwnedMatchesRelease`, `assertCommitCount`, `assertTreeUnchanged`. Runner: `bun <runner> [--check] [--overwrite] [<ref>]`, default ref `tamdomasource/release`, exits 0 done or no-op, 2 stopped, 1 error. Stopped output contains path list plus `Run /seed-issue with the diff, then rerun with --overwrite`.

## 5. Do-not, reasons and exceptions

- Do not edit the runner, harness, run-fixtures, package keys, docs, or forwards. Reason: owned by other briefs. Exception: none.
- Do not reuse old deleted fixture files or import `RUNNER_PATH` for anything except the new-runner spawn. Reason: old stages are gone; transition brief owns old-checkout spawns. Exception: none.
- Do not create `test/replay-consumer.ts`. Reason: reserved to update-replay-harness. Exception: none.
- Do not assert on message wording beyond the literal seed-issue line, command strings, and commit first line; assert state. Reason: wording checks are brittle. Exception: none.
- Do not change locked scope or interfaces; return a mismatch with evidence to the plan author instead of changing scope or an interface. Reason: briefs are contracts. Exception: a revised brief from B authorizing that change.
- Restated: this brief adds five fixture files only; anything missing in the harness is a mismatch, not a local harness edit, unless B revises the brief.

## 6. Ordered steps

1. Read the harness helpers and runner flags (criteria 1-3).
2. Write `lifecycle-clean.fixtures.ts` and run it directly with `bun` until green (criteria 1-3). Red then green: run once against a deliberately wrong expected sha to see it fail, then fix.
3. Write `lifecycle-noop.fixtures.ts`, `lifecycle-retired.fixtures.ts` (criteria 1-3), running each directly.
4. Write `lifecycle-edits.fixtures.ts`, `lifecycle-first-adoption.fixtures.ts` (criteria 1-3), running each directly.
5. Run `bun run test:factory-update` for the whole suite so far and confirm the tmpdir log path (criterion 4).

Advisory size: 5 files, under 20 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
AKROGON_BASE=5234db4668636cd438d31e14199d17a2cd65e601 bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted checks: `bun .claude/skills/admin-factory-update/test/<file>` per fixture, then `bun run test:factory-update`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted per-file runs, suite run, and log path. Log path is the end-to-end artifact for this slice.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
