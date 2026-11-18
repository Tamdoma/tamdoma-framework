# Brief 4: delete per-driver strip lists; move the landing fixture source

## 1. Goal

Plan D6–D7: every per-driver strip list is deleted (the shared exclusion list landed in wave 1 covers all their entries), and `LANDING_FIXTURE_SOURCE` in `capture-shared.ts` resolves inside the committed fixture tree instead of an absolute `issues/chart/` path. Criteria 4 and 5.

## 2. Acceptance criteria

1. These declarations and every `for (const rel of …)` loop that applies them are gone, with nothing else deleted:
   - `REPLAY_TEST_RELS` in `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (exported constant), `capture-landing.ts`, `capture-research.ts`
   - `LOCAL_TEST_RELS` in `capture-local.ts` (a `...REPLAY_TEST_RELS` spread — the import of `REPLAY_TEST_RELS` goes too if it becomes unused)
   - `SPINE_TEST_RELS` in `capture-stage-4-pitch.ts`
   - `STRIP_RELS` in `capture-finalize.ts`, `capture-landing-composition.ts`, `capture-ia.ts`, `capture-phrases.ts`, `capture-reads.ts`, `capture-seo-planning.ts`, `capture-wireframes.ts`
   - `TRIAL_MACHINERY` in `.claude/workflow/scripts/run-satellite-live-replay.ts`
   - `CAPTURE_MACHINERY` in `.claude/workflow/scripts/run-satellite-cadence-capture.ts` (it is `export`ed — remove the declaration; the already-updated test no longer imports it)
2. Imports of `REPLAY_TEST_RELS` in `capture-local.ts`, `capture-review.ts`, `capture-verify.ts`, `capture-website.ts` are removed only where the constant becomes unused.
3. `LANDING_FIXTURE_SOURCE` in `capture-shared.ts` becomes `path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'client-voice-spine', 'landing-inputs')` — the committed tree created in the test commit; its two readers (`capture-landing.ts`, `capture-review.ts`) need no change.
4. `grep -rn "issues/chart" .claude/` shows no `issues/chart` string in any `.ts` executable path (comments, transcripts, READMEs may remain); specifically `capture-shared.ts` no longer contains it.
5. `bun test --isolate ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` exits 0 and `bun --bun tsc`-style type errors are absent — run `bun run hooks:typecheck` if it exists (check `package.json` scripts first; use whatever typecheck script the repo defines for `.claude/` code), otherwise `bun test` green is the gate.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:49,61` — `LANDING_FIXTURE_SOURCE`, `REPLAY_TEST_RELS`.
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts:125,618` — `CAPTURE_MACHINERY` and its strip loop in `stageMaterialize`.
- `.claude/workflow/scripts/run-satellite-live-replay.ts:1967,2203` — `TRIAL_MACHINERY` and its strip loop in `runTrial`.
- `.claude/workflow/scripts/lib/consumer-exclusions.ts` — the landed shared list (read for context only).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only): the 17 driver/script files listed in criterion 1–2 plus `capture-shared.ts`. Wave/commit records: wave 2, no unmet prerequisites, no shared test resource, worker worktree created at the leaf's committed HEAD `c4e958db8c`.

Rules for deletion:

- Remove the constant declaration and its `for (const rel of …)` loop; keep the comments that document *why* the consumer holds no judges only where they still document behavior elsewhere (e.g. a comment naming the exclusion list may be updated to say "the shared consumer exclusion list" in one line, or deleted — pick the smaller diff).
- Keep `CONSUMER_KEPT`/`DIR_KEPT` in `capture-stage-4-pitch.ts` (failure-evidence reducer, not a strip list), every driver's `.env` sweep, and `assertNoReplaySeams`.
- In `run-satellite-cadence-capture.ts` delete the `CAPTURE_MACHINERY` export and the `for (const rel of CAPTURE_MACHINERY) { fs.rmSync(...) }` block in `stageMaterialize`; keep the `.env` basename sweep right after it.
- In `run-satellite-live-replay.ts` delete `TRIAL_MACHINERY` and its strip loop in `runTrial`; keep the `.env` sweep.

## 5. Do-not, reasons and exceptions

- Do not delete staging seeds, `stageArtifacts`, `copyInto` calls or `restoreSnapshot` — those stage inputs, not judges.
- Do not edit tests (the cadence test was already updated in the test commit) and do not touch `landing-inputs/` files.
- Do not change `mergeAvailableModels`, `applySessionEnv`, `STRIPPED_ENV` lists — those are env handling, not strip lists.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand; to set work aside commit it as WIP, then `git reset --soft c4e958db8c` and make the one returned commit.

## 6. Ordered steps

1. `capture-shared.ts`: repoint `LANDING_FIXTURE_SOURCE`, delete `REPLAY_TEST_RELS` (criterion 3).
2. Delete the strip declarations/loops and stale imports across the 16 other files (criterion 1–2).
3. Run the grep check (criterion 4) and the cadence test (criterion 5).
4. Commit all changes as ONE commit.

Advisory size: 17 files, mechanical edits, under 40 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once)
- `akrogon run-check --name u4-cadence-test -- bun test --isolate ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts`
- `akrogon run-check --name u4-chart-grep -- sh -c 'grep -rn "issues/chart" .claude/ || true'`
- `akrogon run-check --name u4-typecheck -- bun run hooks:typecheck` (if that script exists in package.json; else name the repo's typecheck for `.claude/` code)

Cite each printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Cadence test exits 0; grep shows no executable `issues/chart` input path; typecheck (if it exists) green; one commit on the worktree HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
