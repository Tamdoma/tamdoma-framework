# Brief U8: reads capture driver and fixture docs for the read-scope cut

## 1. Goal

Make the reads recording driver fit the cut scope:
- Cases are `national`, `ecommerce` and `buffalo`. `buffalo-rerun` goes.
- A Buffalo run stopped by a CAPTCHA is kept, not committed.
- A new `--resume` resumes it in a fresh consumer on the `targeted` route, after the operator has solved the CAPTCHA.

Update the stage 3 fixture docs to match. Plan decision D15 and restart boundaries (`plan.md` in the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/competition-read-skill/`). This is recording tooling. No test expectation lives here.

## 2. Acceptance criteria

1. `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --help` prints usage with `--case national|ecommerce|buffalo [--resume <stopped-dir>] [--evidence-root <dir>]` and the run order `national, ecommerce, buffalo`. `--case buffalo-rerun` exits non-zero naming the allowed cases. `--resume` with a case other than `buffalo` exits non-zero.
2. A finished run whose run folder has no `stop.yaml` is recorded as now into `reads/<case>/`. `run/` holds `reads-plan.yaml`, `reads/`, `report.yaml`, `log.md`, and also `stops/` when present (criterion 3's test reads `run/stops/*.yaml`).
3. A finished run whose run folder still has `stop.yaml` (CAPTCHA) writes nothing into `reads/<case>/`.
   - It keeps the whole recording at `<evidence-root>/<case>-stopped-<UTC stamp>/`: `run/` with every file the session left (including `stop.yaml` and `pending/`), `session/` and `meta.json`.
   - It prints `stopped at CAPTCHA: rerun after the operator solves it: bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case buffalo --resume <that dir>`.
   - It exits 3.
4. `--resume <stopped-dir>`:
   - Seeds `<stopped-dir>/run/` (except `log.md` and `report.yaml`) into the fresh consumer's run folder before launch, and launches with operator values for the `targeted` route. The `targeted` subroutine clears the stop and re-plans.
   - Its session transcript is recorded as the next free `session/transcript-child-<n>.jsonl` (`n` = 2, 3, ...). Earlier attempts' `transcript-child*.jsonl` are copied in unchanged. The first attempt's `captures/pretool-browser.json` is kept.
   - `meta.json` `google_page_loads` sums all transcripts. It adds `resumed_from` with the earlier attempts' session ids. Cost and wall time are those of this session, and the earlier metas are listed under `attempts`.
   - The same stopped and finished rules (criteria 2, 3) apply to the resumed run, so a second CAPTCHA chains.
5. A no-launch check passes: a stubbed `deps.launch` run (the `runCase` export) through one stopped run and one resume, with fake run folders and transcripts in a temp dir. It shows criteria 2-4 file layouts. Write it as a throwaway script under `$TMPDIR`, run it, paste its output, and delete it. Commit no new test.
6. `bun run hooks:typecheck` and `bun run lint` exit 0.
7. `README.md` stage 3 and the `stages.json` stage 3 `provenance` describe the three cases, the read-scope cut (office home plus up to 10 services per office, no town reads, one office per sitting with a 4-minute office pause), saved titles, the stopped and resume flow, and the run order. There is no `buffalo-rerun` and no two-run stability check. The re-record trigger list adds the settings `google_load_pause_seconds` and `office_pause_seconds` keys.

## 3. Read first

- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts` (whole file): `CASES`, `RUN_FILES`, `writeSession`, `googlePageLoads`, `writeRecording`, `capture`, `runCase`, `USAGE`
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts`: `captureStage`, `StageSpec`, `record`. Check how `operatorValues` and `route` reach the drafted handoff. `UserOverlay` in `.claude/hooks/types/contracts.ts:211` has `route?`.
- `.claude/workspaces/website/blueprints/local-business-website.md`, the `competition-research` phase and its route
- `.claude/skills/arch-extract-competition-data/SKILL.md` (Dispatch: `targeted` when the objective resumes after a CAPTCHA stop), `subroutines/targeted/resume-reads.md`
- `.claude/hooks/tests/fixtures/ia-spine/README.md` stage 3 (lines 43-67), `stages.json` stage 3
- `.claude/hooks/tests/ia-spine.test.ts` stage 3, read only: `transcriptLines` reads every `session/transcript-child*.jsonl`, and criterion 3 reads `run/stops/`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths:
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts`
- `.claude/hooks/tests/fixtures/ia-spine/README.md` (stage 3 section only)
- `.claude/hooks/tests/fixtures/ia-spine/stages.json` (stage 3 `provenance` only)

No prerequisite unit. No shared test resource.

- `CASES` drops `buffalo-rerun`. `READ_TIMEOUT_MS` stays 2 hours. Update its comment: 33 reads, 66 loads, about 55 minutes.
- Stopped detection: `stop.yaml` exists in the consumer run folder after the session.
- Resume operator values: route `targeted` if the resolver takes the overlay route. If it does not, use the objective text the SKILL Dispatch names ("resume the reads after a CAPTCHA stop in deliverable_dir"). Report which one works.
- The stopped dir layout equals the recorded case layout (`run/`, `session/`, `meta.json`), so resume reads it the same way.
- Keep `runCase(name, evidenceRoot, deps)` exported for the stub check. Add the resume dir as a parameter or option. Keep the signature small.

## 5. Do-not, reasons and exceptions

- Do not launch a real session, open Chrome or touch Google. Recordings belong to A under the grants. Only stubbed launches are allowed.
- Do not edit `ia-spine.test.ts`, recordings under `reads/`, `phrases/` or other stages' README sections. Tests and recordings are locked. A planned test that conflicts with this layout is a mismatch you return to A.
- Do not edit the skill, scripts or `capture-shared.ts`. U6 and U7 own the skill. `capture-shared.ts` is shared by other drivers. If it truly lacks a hook you need, return a mismatch.
- Do not keep the throwaway stub check in the repo. Planned tests are the leaf's only tests.
- Reasons and exceptions, restated: no live calls (the grants cover A only). Tests, recordings and others' files are locked or owned elsewhere, and the exception is a revised brief from A. The stub check stays out of the repo, with no exception.

## 6. Ordered steps

1. Install: `bun install --frozen-lockfile --backend=copyfile`.
2. `capture-reads.ts`: cases and usage (criterion 1), recorded `stops/` (criterion 2), stopped keep (criterion 3), resume (criterion 4).
3. Stub check (criterion 5).
4. README stage 3 and `stages.json` provenance (criterion 7).
5. Typecheck and lint (criterion 6).

Advisory size: 3 files, under 20 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:
- `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --help`
- `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case buffalo-rerun` (expect non-zero)
- your throwaway stub script
- `bun run hooks:typecheck`
- `bun run lint`

## 8. Done-when, evidence and report

All criteria hold, with each `check <label>: <exit> <path>` line cited. Commit only your owned paths in one commit, for example `chore: reads capture driver resumes a stopped Buffalo run`.

All three files match the repo's test-file path rule, so the commit message ends with one trailer line per file:
- `Test-Change: .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts recording driver: buffalo-rerun removed, stopped runs kept, --resume added (read-scope F9/F10, plan D15); no test expectation`
- `Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md stage 3 text for the read-scope cut (plan D15)`
- `Test-Change: .claude/hooks/tests/fixtures/ia-spine/stages.json stage 3 provenance for the read-scope cut (plan D15); mode and name unchanged`

Add no co-author line. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
