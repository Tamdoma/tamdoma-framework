# Brief 4: IA recordings (U4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/ia-skill-revamp-u4`. Wave 2. U1 (scripts), U2 (skill docs) and U3 (blueprints, audit rules) have landed at this worktree's HEAD. Shared test resource: the paid run grant (below).

## 1. Goal

Record the real `arch-create-ia` runs, the two audit runs and the keyword-intent run that stage 4 of `ia-spine.test.ts` and `keyword-intent.test.ts` replay. Then add the stage 4 row and README section (plan D20, D21).

## 2. Acceptance criteria

All tests are planned and committed. You write and edit no test.

1. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern 'stage 4'` passes every test (tags `[ia-c1]`…`[ia-c15]`, `[ia-c13a]`).
2. `bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts` passes (`[ia-c12]`).
3. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` passes in full. Stages 1-3 stay green.
4. Every recording is real session output, byte for byte. Nothing under `run/`, `output/` or `audit/` is hand-patched.

## 3. Read first

- `.claude/hooks/tests/ia-spine.test.ts:2163-2753`: what each recording must hold. In particular:
  - `iaRun`, `checkPlan`, `handoffSection`.
  - `[ia-c6]` reads `ia/titles/run/{competitors.yaml,suggestions.yaml}` and `meta.json` `launch_command` containing `claude-opus-5-5`.
  - `[ia-c11]` reads `audit/<accept|refuse>/report.md` frontmatter `verdict`.
- `.claude/hooks/tests/keyword-intent.test.ts`: needs `handoff.json`, `meta.json` (`framework_revision`, `launch_command` with `claude-opus-5-5` and `medium`, `transcript_path.parent/child`), `result.json`, `output/ia.md`, `output/page-plan.yaml`.
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts` and `capture-phrases.ts`, plus `../../client-voice-spine/scripts/capture-shared.ts`. Copy this driver pattern: archive HEAD into a consumer without the fixture tree and without `ia-spine.test.ts` / `keyword-intent.test.ts`, stage inputs, draft the handoff through the resolver, run one session, then write `run/`, `session/`, `meta.json`.
- `.claude/hooks/tests/fixtures/ia-spine/README.md`, `stages.json`, `fixtures/keyword-intent/README.md`.
- `.claude/skills/arch-create-ia/SKILL.md` (inputs `phrases_path`, `competition_report_path`, `business_data_path`; outputs in `deliverable_dir`) and the three blueprints' `information-architecture` phase.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned paths:
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts` (new)
- `.claude/hooks/tests/fixtures/ia-spine/ia/**`
- `.claude/hooks/tests/fixtures/ia-spine/audit/**`
- `.claude/hooks/tests/fixtures/keyword-intent/**`
- `.claude/hooks/tests/fixtures/ia-spine/stages.json`
- `.claude/hooks/tests/fixtures/ia-spine/README.md`

`capture-ia.ts` cases. One session each, from a clean committed worktree:
- `--case buffalo|national|ecommerce`:
  - Blueprint per case as in `capture-reads.ts`. Phase `information-architecture`, route `default` / `national-brand` / `ecommerce`.
  - Stage the case business folder at `.spec/shared/business/`, `phrases/<case>/run/phrases.yaml` at the keywords deliverable, and `reads/<case>/run/{reads-plan.yaml,reads/,report.yaml}` at the competition deliverable folder.
  - Write `fixtures/ia-spine/ia/<case>/`:
    - `run/`: `ia.md` (the session's `[project].md` copied under this fixed name), `navigation.md`, `page-plan.yaml`, `competitors.yaml`, `suggestions.yaml` when written, and `log.md` (the execution log).
    - `session/`
    - `meta.json`: capture command, source revision, UTC date, claude version, pins, model usage, cost, wall time, launch command.
- `--case titles`:
  - Stage `fixtures/ia-spine/ia-hand/titles/` (`phrases.yaml`, `competition/`, `business/`).
  - Dispatch only `detection/competitors` then `mapping/title-suggestions` through the skill's local planning, with a handoff objective naming those two.
  - Write `ia/titles/{run/(competitors.yaml, suggestions.yaml, log.md), session/, meta.json}`.
- `--audit accept|refuse`:
  - Run `test-audit-deliverable` on the recorded Buffalo deliverable (`ia/buffalo/run/`) with its inputs staged. `refuse` stages it without `page-plan.yaml`.
  - Write `fixtures/ia-spine/audit/<accept|refuse>/{report.md, session/, meta.json}`. `report.md` is the audit's QA report, whose frontmatter `verdict` must be `pass` / `fail`.
- `--keyword-intent`:
  - Re-record `fixtures/keyword-intent/` on the e-commerce case inputs (same staging as `--case ecommerce`), launched with `--model claude-opus-5-5` and effort `medium` as the old `meta.json` `launch_command` did.
  - Write `handoff.json`, `meta.json`, `result.json`, `transcript-child.jsonl`, and `output/{ia.md, navigation.md, page-plan.yaml, log.md}`.
  - Delete `catalog.md`.
  - Rewrite `keyword-intent/README.md` for the new inputs and the driver command.

`stages.json` gets `{"n": 4, "name": "IA tree and plan", "mode": "real", "provenance": "<scripts run real and the recordings they replay>"}`. The README gets a "Stage 4: IA tree and plan" section: inputs, recordings, capture commands, restart boundary (a case; audit cases need the Buffalo case), and re-record triggers. The triggers are any change to:
- `arch-create-ia` SKILL.md, subroutines, kit, libraries or scripts
- the keyword settings `merge_bands`
- the case business folder
- the recorded phrases or reads
- the model pin
- `test-audit-deliverable` (audit cases)

Run grant `grants[0]`:
- At most 10 recorded skill runs for this whole leaf. Prior use is 0.
- Planned: buffalo, national, ecommerce, titles, audit accept, audit refuse, keyword-intent = 7. That leaves 3 retries.
- Before every launch that can reach a paid model session, append one line to `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/ia-skill-revamp/implementation/report.md` under `## Run grant count lines`: `- grants[0] launch <n>/10: <case> <UTC time> (prior <n-1>)`.
- Stop and return when a launch would be the 11th.
- Free checks (`validate-handoff.ts`, `inject-context.ts --page N`, the replay tests) are not launches. Run them before each launch.

Recording order:
1. buffalo. Run the stage 4 tests that read it.
2. national, ecommerce, titles.
3. audit accept, audit refuse.
4. keyword-intent.

A model-facing input change makes earlier recordings stale. So if the Buffalo recording fails a test because of the skill's instructions (SKILL.md, subroutines, kit, libraries), stop and return a mismatch before recording more. Give the failing assertion, the recorded output lines and the smallest instruction fix.

## 5. Do-not, reasons and exceptions

- Do not edit `arch-create-ia/**`, any test, or files outside the owned paths. A failing check caused by skill text or scripts is a mismatch for A, never a local patch. The exception is a revised brief from A.
- Do not hand-patch recordings. They are evidence of real runs. The only exception is replacing the consumer path with `<consumer>` in `session/` files, as the other drivers do.
- Do not exceed 10 launches in total, or launch without first writing the count line. The grant binds.
- Never open, print or write `.env` files. Credentials, if any, stay inside the run process.
- Run each launch through `akrogon run-check --name <label> -- <cmd>` and wait on its exit. Do not sleep and read logs. Do not stop processes by pattern. Use `akrogon stop-run <run-id>`.

Reasons restated: the skill and scripts are other units' code under A's review. Recordings must be real. The grant is a hard operator bound. Kept output through run-check is the evidence. A revised brief is the only exception.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Write `capture-ia.ts`. Commit it (the driver archives committed HEAD).
3. Free checks for buffalo (handoff valid, inject-context pages). Then write the count line and record buffalo. Commit the recording. Run the stage 4 tests.
4. Repeat for national, ecommerce and titles, committing each.
5. Record audit accept and refuse.
6. Record keyword-intent. Update its README.
7. Add the `stages.json` row and the README stage 4 section. Run criteria 1-3. Commit.

Advisory size: about 6 authored files plus recordings. Each IA session takes minutes. Under 80 turns.

## 7. Commands

- `akrogon run-check --name u4-<case> -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-ia.ts --case <case>` (and `--audit <x>`, `--keyword-intent`)
- `akrogon run-check --name u4-stage4 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern 'stage 4'`
- `akrogon run-check --name u4-kwi -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts`
- `akrogon run-check --name u4-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`

## 8. Done-when and report

Done when criteria 1-4 hold.

The report includes:
- each `check <label>: <exit> <path>` line
- each launch with its case, count line, cost and wall time from `meta.json`
- the commit ids

Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
