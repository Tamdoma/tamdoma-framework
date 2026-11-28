# Brief 5: declared-surfaces composer + image-slot repair + apply-change compositions captures (leaf composition-contract-by-prop, capture wave U5)

## 1. Goal

Re-record three recording sets whose model-facing inputs this leaf changes: `declared-surfaces/recordings/composer`, `image-slot-assignment/recordings/repair`, and `apply-change-routes/recordings/compositions`. Plan decisions D8/D9/D10, leaf criterion 5. The image-slot `audit` recording is NOT re-captured (D9 judgment: its prompt embeds none of the changed text and the session never read contracts.md — but the repair capture consumes the committed audit's `repairs.json`, which is fine as-is).

## 2. Numbered acceptance criteria

1. `declared-surfaces/scripts/capture.ts --stage composer` exits 0; `recordings/composer/` is fresh; committed. Do NOT re-capture design-system or components stages (their prompts carry no compositions contract text — verified).
2. `image-slot-assignment/scripts/capture.ts repair` exits 0; `recordings/repair/` is fresh; committed. Do NOT re-capture audit.
3. `run-apply-change-proof.ts --case compositions` exits 0 and `check-apply-change-proof.ts --record` exits 0; `apply-change-routes/recordings/compositions/` is fresh; committed. Do NOT re-run the write-content cases (their prompts carry none of the changed text).
4. Every committed recording carries provenance (meta.json capture_command/source_revision).
5. Final targeted proofs pass: `bun test ./.claude/hooks/tests/declared-surfaces.test.ts`, `bun test ./.claude/hooks/tests/media-intake-spine.test.ts`, `bun test ./.claude/hooks/tests/apply-change-routes.test.ts`, `bun test ./.claude/hooks/tests/apply-change-proof.test.ts`, `bun test ./.claude/hooks/tests/apply-change-recordings.test.ts`. Test failures caused by expectations written against old recording shapes are a mismatch you return — you never edit tests.

## 3. Read-first list

- The three capture drivers' headers: `.claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts`, `.claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts`, `.claude/workflow/scripts/run-apply-change-proof.ts` and `check-apply-change-proof.ts`
- `check-apply-change-proof.ts` usage: note whether `--record` needs `--evidence-dir` (read the usage text)
- ponytail.md in the implement-issue skill folder

## 4. Hard rules for captures

1. **Never run two capture drivers at once.** Commit each recording before starting the next driver.
2. **Every capture runs through `akrogon run-check --name u5-<label> -- bun <driver> [args]`**, timeout at least 1200 s (these drivers run 33-95 s historically, apply-change up to ~3 min). Cite the `check <label>: <exit> <path>` lines in your report.
3. **Paid-session rule**: one launch per recording. A red capture is not relaunched until a free reproduction of the cause passes after repair; if the cause is the leaf's model-facing edits making a session halt, that is a mismatch — return it with evidence.
4. Before the first capture: `pgrep -af 'run-context-acceptance|run-apply-change-proof|record-composition-spine'` must print nothing (the apply-change driver shares `.temp/proof-34b/consumer` with the spine drivers; the other two use their own lane consumers). Report a match to A; never kill by pattern.
5. The worktree must be clean and committed before each driver starts.
6. `bun install --frozen-lockfile --backend=copyfile` first if node_modules is absent.
7. Never run `git stash`. Never edit test files. Never hand-patch recording output.

## 5. Do-not

- Do not write or edit any test file — a red planned test after correct capture is a mismatch returned to A.
- Do not run `git stash` ever — worktrees share one stash.
- Do not hand-edit any file under `recordings/` — captured bytes only.
- No scope creep; return a mismatch with evidence instead — the exception is a revised brief from A.
- Restated: no test edits, no stash, no hand-patching, serial captures, mismatch over improvisation.

## 6. Ordered steps

1. `bun install` if needed; `pgrep` check.
2. `akrogon run-check --name u5-capture-composer -- bun .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts --stage composer`. On exit 0, commit `recordings/composer/`: `capture: declared-surfaces composer re-recording`.
3. `akrogon run-check --name u5-capture-isarepair -- bun .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts repair`. Commit `recordings/repair/`.
4. `akrogon run-check --name u5-acp-run -- bun .claude/workflow/scripts/run-apply-change-proof.ts --case compositions`, then `akrogon run-check --name u5-acp-record -- bun .claude/workflow/scripts/check-apply-change-proof.ts --record` (add `--evidence-dir` if usage requires it — read it). Commit `recordings/compositions/`.
5. Run the five targeted replay tests from criterion 5, each through `akrogon run-check --name u5-replay-<short> -- bun test ...`.
6. Report: commit IDs, cited check lines, wall times.

Advisory size: 3 commits plus proofs, under 80 turns.

## 7. Commands

Exactly the run-check invocations in section 6.

## 8. Done-when, evidence and report

Criteria 1-5 green; commits and check lines cited. **Test-Change trailers**: each capture commit's message ends with `Test-Change: <recording tree path> composition-contract-by-prop D9/criterion 5: re-recorded because <stale input>; fresh capture, no existing expectation changed` per tree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
