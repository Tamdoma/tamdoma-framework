# Brief 8: U8 capture driver for the loose-judgment amendment

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-skill-revamp-u8` (detached at lane HEAD 17590b7b7b). Wave 4, parallel with U6 (scripts) and U7 (prose). No shared test resource.

## 1. Goal

Make `capture-wireframes.ts` advance on exit codes, files and phase state only (plan AM5, AM6, AM11, design L1). The Buffalo prep gate now exits 0 with no operator answer, so the THIN_READ acceptance goes. A content-parsing retry that fails on a page the vendor never returned no longer stops the driver, because the evidence checks decide.

## 2. Acceptance criteria

1. In `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts`:
   - Remove `acceptThin`, `thinProblems`, the `THIN_READ` regex, the `TriageEntry` type and the `ACCEPTANCE` constant if nothing else uses it, and the `gate.stdout.includes('THIN_READ /bed-bugs')` check.
   - `prep-gate` expects exit 0 for every case.
   - No line in the driver tests or matches the stdout, stderr or log text of a model, triage report or gate. Parsing a script's JSON output for ids, as `manifestIds` does, is allowed.
2. Buffalo steps, in order: `prep-gate`, `wireframing`, `finalize`, then the round-2 steps (`build-parse-list`, `content-parsing`, `build-digests`, `check-evidence`, `plan-units`, `reconcile-add`, `sync-units`), then `finalize-rerun`. Keep the existing names. No step name starts with `accept`.
3. The round-2 `content-parsing` step accepts any exit code and records it with its stdout. `build-digests` and `check-evidence` keep `[0]` and decide (AM11).
4. The header comment describes the current flow: no THIN_READ, no acceptance, and content-parsing decided by the evidence checks.
5. `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --help` exits 0, and `bunx tsc --noEmit --strict --skipLibCheck --module esnext --moduleResolution bundler --target esnext --types bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` reports no error in `capture-wireframes.ts`. Errors in imported files are not yours. List them if any.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/wireframe-skill-revamp/plan.md`: `## Amendment: loose judgment (2026-11-17)` AM5, AM6, AM11. Also D24, D25 and IN9 for the driver's role.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/serp-wireframing/wireframe-skill-revamp/implementation/brief-5.md`, the brief that built this driver.
- `capture-wireframes.ts`, whole (541 lines). Look closely at `step` (around line 160), `prep` (around line 292), `acceptThin` (around 305-335) and `addWithheld` (around 360).
- `.claude/hooks/tests/ia-spine.test.ts`, `[wf-c3-recorded]` and `[wf-c4a-recorded]` (the step contract). Do not edit.

## 4. Change list and interfaces

Owned: `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts`. Nothing else.

This path sits under `tests/fixtures/`, so the repo counts it as a test file. Editing it is your assigned unit (plan AM9). A adds the `Test-Change:` trailer at cherry-pick. This is the one exception to the no-test-edit rule in section 5.

`step(run, name, argv, expected)` takes a list of accepted exit codes. To accept any exit, use the smallest change to `step` that keeps the existing callers unchanged. Do not use a catch or a fallback.

## 5. Do-not, reasons and exceptions

- Do not run a capture: no `--case` run, no `claude` session, no paid call. A runs captures under the grant with count lines.
- Do not edit `ia-spine.test.ts`, `stages.json`, the fixtures README, any other fixture, or any skill, script or library. A needed change there is a mismatch.
- Do not add a new check on text, a retry loop, or proof machinery.
- Never open, print or write `.env` or `.env.*`. Dummy credentials stay in the child environment only.
- No broad try/catch and no fallback values. A failed step keeps writing its output to the failure dir and exits non-zero.

Reasons and exceptions: captures are paid and A counts them under the grant, text matching is what the operator removed (L1), and the other paths belong to U6, U7 or A. The only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`. Read section 3.
2. Remove the acceptance path and set the prep-gate exit (criteria 1, 2).
3. Change the content-parsing step's accepted exit (criterion 3).
4. Update the header (criterion 4).
5. Run section 7. Commit once: `test: drop the THIN_READ acceptance and text matching from the wireframe capture`. No co-author line.

Advisory size: 1 file, under 12 turns.

## 7. Commands

- `akrogon run-check --name u8-help -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts --help`
- `akrogon run-check --name u8-tsc -- bunx tsc --noEmit --strict --skipLibCheck --module esnext --moduleResolution bundler --target esnext --types bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts`
- `grep -n -i "thin\|accept\|includes(\|\.test(" .claude/hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` (paste the output and explain each remaining line)

## 8. Done-when, evidence and report

Done when criteria 1-5 hold on your commit. Cite each `check <label>: <exit> <path>` line and the grep output.

Return the commit id and fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results with check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
