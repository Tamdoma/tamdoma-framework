# Brief 7: adapter tests, caller updates, checksums

## 1. Goal

Cover the adapter and the repair gate check with tests (plan D11, D14): one labeled adapter test file, existing 8-arg repair callers moved to 9 args, and a surgical checksums update as the last hook-tree write.

## 2. Numbered acceptance criteria

1. New `.claude/hooks/tests/gate-repairs-adapter.test.ts` holds one `adapter: <route>` block per each of the six routes over recorded findings fixtures: a failing fixture yields the exact envelope, a passing fixture yields `repairs: []`, a halt fixture writes no new file (pre-existing target untouched), and a failed unit whose output file exists is still listed.
2. The same file covers the unmappable block case (exit 1, `UNMAPPABLE_FINDING` naming route, code, unit, no file) and the repair refusals by driving the real CLIs: stale envelope against a newer gate handoff refused even though the old round's own log is complete and valid, plus missing-log and halted-log refusals, plus the matching empty-repairs acceptance (exit 0, zero handoffs).
3. Every existing 8-arg `repair` caller (grep `batch-lane.ts repair` call sites, including `batch-lane-fixtures.test.ts` and `batch-scripts.test.ts`) passes a gate handoff fixture as the 9th arg; those suites pass unchanged in intent.
4. `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` is green, and `checksums.json` changes only for hooks-tree files this leaf touched (the new test file, the caller updates in criterion 3, and the brief-3 `validate-handoff-schema.test.ts` catalogue line), via surgical per-file update, no full regen.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` (real-CLI fixture precedent: `TAMDOMA_TEST_SPEC_ROOT`, `/.spec/...` log paths, validator runs; copy its setup)
- `.claude/skills/_shared/scripts/gate-repairs.ts` and the `repair` function in `batch-lane.ts` (exact CLIs under test)
- `.claude/hooks/scripts/generate-checksums.ts` (exported per-file generator for criterion 4)
- Pattern to copy: `batch-lane-fixtures.test.ts` `run()` helper and fixture writers.

## 4. Change list and needed interfaces

- New `.claude/hooks/tests/gate-repairs-adapter.test.ts` (bun:test). Fixtures under `.temp/gate-repairs-adapter-test/` (gitignored), written by the test. Adapter cases drive `gate-repairs.ts emit`; refusal cases drive `batch-lane.ts repair` with gate handoff JSON plus log fixtures. The stale case needs two gate handoffs (old id in envelope, newer id passed) where the old run's log is complete and valid.
- Existing caller updates: add a minimal gate handoff fixture (matching id, valid log) wherever a test calls `repair`. No assertion-weakening: only the added argument plus its fixture.
- `checksums.json`: surgical per-file update last, after the final hook-tree edit, covering the new test file plus every other hooks-tree file this leaf changed (verify with `git status`/`git diff --stat`); confirm the diff scope; no full regen.
- Shell note: run file-scoped tests as `bun test ./<path>` with the `./` prefix or bun matches zero tests green.

## 5. Do-not, reasons and exceptions

- Do not edit `gate-repairs.ts` or `batch-lane.ts` behavior; reason: those units are landed — a red test is either a test bug (fix the test) or a real defect (return a mismatch with the failing output, do not patch around it). Exception: none.
- Do not weaken existing assertions to green; reason: coverage must not shrink. Exception: none.
- Do not full-regen checksums; reason: the base has drifted and regen would commit upstream noise. Exception: none.
- Restated: tests and caller args only, no behavior edits, no weakened asserts, surgical checksums; real defects return as mismatches.

## 6. Ordered steps

1. Read the §3 files; grep every `repair` call site.
2. Write the six `adapter:` blocks with recorded fixtures for criterion 1; run to show the file green against the landed adapter (red would be a mismatch per §5).
3. Write the refusal and acceptance cases for criterion 2, including the stale-handoff case with a complete valid old log.
4. Update existing callers to 9 args for criterion 3; run the touched suites.
5. Surgical checksums update for criterion 4; confirm the diff scope; run the §7 command.

Advisory size: about 4 files, about 16 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for §6: `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` plus `bun test` on each touched existing suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted suite outputs and the checksums diff stat. Record any caller whose 9th-arg update was non-mechanical.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
