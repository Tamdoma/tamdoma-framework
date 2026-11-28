# Brief 4: composition-spine capture chain (leaf composition-contract-by-prop, capture wave U4)

## 1. Goal

Re-record the composition-spine recordings whose model-facing inputs this leaf changes, in dependency order, each recording committed before the next capture. Plan decisions D9/D10, leaf criterion 5. The recordings: `write-content` + `page-planner` + `design-compose-batch` (one driver), `stage-2`, `finalize`, `landing/{prep,compose,finalize}` (one driver), plus the stage-10 input refresh (test-driven, plus possibly the stage-10 re-capture — judgment step below).

## 2. Numbered acceptance criteria

1. `record-composition-spine.ts` exits 0; `recordings/write-content/`, `recordings/page-planner/`, `recordings/design-compose-batch/` are fresh; committed.
2. `capture.ts --stage 2` exits 0; `recordings/stage-2/` is fresh; committed.
3. Stage-10 inputs: re-migrate `recordings/stage-2/output/templates/service.json` (blocks→items, headline→heading prop renames, exactly the migration in `composition-spine.test.ts` `migratedServiceComposition`) into `recordings/stage-10/inputs/composition.json`; re-derive page data with `extract-template-family.ts` (the exact invocation is in `composition-spine.test.ts` `extractionArgs` + the test body: `--family services --composition <the committed inputs/composition.json> --members <json of ["plumbing","drain-cleaning"]> --writer-manifest fixtures/composition-spine/family/content/manifest.yaml --writer fixtures/composition-spine/family/content --site-media-map <empty site-media-map-v1 json> --component-map fixtures/composition-spine/family/component-library/_component-map.json --out <tmp>`) and overwrite `recordings/stage-10/inputs/page-data/services/{plumbing,drain-cleaning}.json` with the derived bytes; then run `bun test ./.claude/hooks/tests/composition-spine.test.ts -t "stage 6"` (or the file's stage-6 test names — read them) and both byte-equality tests must pass. Commit. If the derived bytes are byte-identical to the committed ones, still commit nothing new — instead verify and note it. If inputs changed byte-wise, additionally re-capture stage-10 (`capture.ts --stage 10`) and commit; if inputs did not change, do NOT re-capture stage-10 (the D9 judgment: prompt clean, inputs unchanged — no fresh run; record this reasoning in your report).
4. `capture-finalize.ts` exits 0; `recordings/finalize/` is fresh; committed.
5. `capture-landing-composition.ts` exits 0; `recordings/landing/{prep,compose,finalize}/` are fresh; committed.
6. Every committed recording carries its provenance (meta.json capture_command, source_revision) — verify by reading one meta.json per recording set.
7. `bun test ./.claude/hooks/tests/composition-spine.test.ts` passes at the end (it replays the spine recordings through their real consumers; run it after the last commit as the unit's final targeted proof — failures inside it that trace to test expectations expecting old recording shapes are a mismatch you return, not a test you edit).

## 3. Read-first list

- `.claude/workflow/scripts/record-composition-spine.ts` header (usage, `--resume` semantics)
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts`, `capture-finalize.ts`, `capture-landing-composition.ts` headers
- `.claude/hooks/tests/composition-spine.test.ts` lines 130-135, 1580-1700 (stage 6 derivation chain — the byte-equality proofs)
- ponytail.md in the implement-issue skill folder

## 4. Hard rules for captures

1. **Never run two capture drivers at once.** Each capture writes recordings into your worktree; commit each recording before starting the next driver. The shared trusted consumer `.temp/proof-34b/consumer` (absolute path in the MAIN checkout) is raced by concurrent lanes.
2. **Every capture runs through `akrogon run-check --name u4-<label> -- bun <driver> [args]`** with a generous shell timeout: spine captures run 33-95 s historically, but set the timeout to at least 1800 s for the record-composition-spine driver (4 sessions) and 1200 s for the others. Cite the `check <label>: <exit> <path>` line in your report.
3. **Paid-session rule**: one launch per recording. If a capture fails red, STOP: do not relaunch. Read the kept log (`akrogon log <path>`) and the driver's error; if the cause is environmental and fixable for free (missing dep, dirty tree, stale consumer), fix it, verify the fix with a free reproduction (e.g. the failing step's non-paid part), and only then relaunch. If the cause is the leaf's implementation (model-facing text makes the session halt), that is a mismatch — return it to A with evidence.
4. Before the first capture: `pgrep -af 'run-context-acceptance|run-apply-change-proof|record-composition-spine'` must print nothing — report if anything matches (do not kill anything by pattern; report to A instead).
5. The worktree must be clean and committed before each driver starts (they archive HEAD).
6. `bun install --frozen-lockfile --backend=copyfile` first if node_modules is absent.
7. Never run `git stash`. Never edit test files. Never hand-patch recording output — recordings are captured, never edited.

## 5. Do-not

- Do not write or edit any test file — a red planned test after correct capture is a mismatch returned to A.
- Do not run `git stash` ever — worktrees share one stash. To set work aside, commit it as WIP; before returning, squash via `git reset --soft` only if told to — here multiple commits are expected, keep them as separate capture commits (see section 6).
- Do not hand-edit any file under `recordings/` — captured bytes only, plus the stage-10 inputs re-migration which is a derivation artifact, done by script.
- No scope creep; return a mismatch with evidence instead — the exception is a revised brief from A.
- Restated: no test edits, no stash, no hand-patching, serial captures with commits between, mismatch over improvisation.

## 6. Ordered steps

1. `bun install` if needed. `pgrep` check (rule 4).
2. `akrogon run-check --name u4-record-spine -- bun .claude/workflow/scripts/record-composition-spine.ts` (full run, no --resume: writer prep guidance changed). Wait for exit. On exit 0: commit `recordings/write-content/ recordings/page-planner/ recordings/design-compose-batch/` (and any other paths the driver rewrote — check `git status`) in one commit: `capture: composition-spine writer/planner/compose re-recording`.
3. `akrogon run-check --name u4-capture-stage2 -- bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 2`. Commit `recordings/stage-2/`: `capture: composition-spine stage-2 re-recording`.
4. Stage-10 input refresh per criterion 3. Write a small one-off migration script under `$TMPDIR` (never in the repo) mirroring `migratedServiceComposition`; diff the migration against committed `inputs/composition.json`; if different, overwrite, run the derivation, overwrite the two page-data files, run the stage-6 tests, commit: `capture: composition-spine stage-10 inputs re-derived`. Then decide the stage-10 re-capture per criterion 3 and record the decision; if re-capturing: `akrogon run-check --name u4-capture-stage10 -- bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 10`, commit.
5. `akrogon run-check --name u4-capture-finalize -- bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-finalize.ts`. Commit `recordings/finalize/`.
6. `akrogon run-check --name u4-capture-landing -- bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts`. Commit `recordings/landing/`.
7. Final targeted proof: `akrogon run-check --name u4-spine-replay -- bun test ./.claude/hooks/tests/composition-spine.test.ts`. If red, diagnose: failures caused by test expectations written against old recording shapes are a mismatch — stop and return with the evidence.
8. Report: commit IDs in order, cited check lines, the stage-10 decision and reason, wall time per capture.

Advisory size: 5-8 commits, under 120 turns (most time is waiting on captures).

## 7. Commands

All captures through `akrogon run-check` as above. Final: `bun test ./.claude/hooks/tests/composition-spine.test.ts` through run-check. No other test commands.

## 8. Done-when, evidence and report

Criteria 1-7 green; commits cited in order; check lines cited. **Test-Change trailers**: recording files are test-file paths — each capture commit's message ends with one `Test-Change: <exact dir or key file path> composition-contract-by-prop D9/criterion 5: re-recorded because <the stale input>; fresh capture, no existing expectation changed` per recording tree touched. Use the directory-level path form for recording trees (e.g. `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2`). The stage-10 inputs commit cites: `composition-contract-by-prop D9: inputs re-migrated/re-derived from the re-recorded stage-2 output (byte-equality proof)`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
