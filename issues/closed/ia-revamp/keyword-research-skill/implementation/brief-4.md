# Brief 4: U4 phrases recording driver

## 1. Goal

Write the capture driver that records one real `arch-research-keywords` run per case (buffalo, national, ecommerce) into `.claude/hooks/tests/fixtures/ia-spine/phrases/<case>/`, plus the README stage 2 section. Plan decision D14 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-research-skill/plan.md`. You build and statically check the driver only. A launches the three paid captures after your commit lands, because each launch needs a grant count line first.

## 2. Acceptance criteria

1. `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case buffalo|national|ecommerce [--evidence-root <dir>]` follows `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts`:
   - It builds a replay consumer from committed HEAD (`createReplayConsumer`) and strips `.claude/hooks/tests/fixtures/ia-spine` and `.claude/hooks/tests/ia-spine.test.ts` from it. The session must not read the replay test (lesson: a capture child can read the replay test).
   - It seeds the case's business folder (`fixtures/ia-spine/<case>/business/`) to consumer `.spec/shared/business/`, and the two saved location lists to `.spec/shared/dataforseo/locations-us.json` and `locations-ads-us.json`. The lists must be made the same way the spine test's `saveLists()` makes them (the real `locations` command over the committed raw answers with a stubbed fetch, or the same function it calls). The replayed `plan.yaml` must then equal the recorded one.
   - Restart boundary: when `phrases/<case>/answers/` already holds files, it seeds them into the run folder's `answers/` before launch, so DataForSEO reuses them at $0.
   - It runs `captureStage` with skill `arch-research-keywords`, phase `keyword-research`, workspace `website`, blueprint `local-business-website` / `national-brand-website` / `ecommerce-website`, and operator values carrying an objective plus `outputs.deliverable_dir` `/.spec/workspaces/website/deliverables/architecture/keywords/` and a `log_path` under `/.spec/workspaces/website/logs/architecture/arch-research-keywords/`. Inputs come from the SKILL.md defaults through the resolver. Add an overlay value only where the resolver reports a field missing.
   - A draft that is not RESOLVED, or a session missing `plan.yaml`, `candidates.yaml`, `groups.yaml`, `phrases.yaml` or the log, stops with a named error.
   - It copies results into `phrases/<case>/`: `answers/` (every `keyword-ideas-*.json`, `search-volume-*.json` and `manifest-*.json` from the run folder's `answers/`), `run/{plan.yaml,candidates.yaml,groups.yaml,phrases.yaml,log.md}`, `session/` (transcripts, captures, handoff, result, consumer path replaced with the `<consumer>` token as the precedent does), and `meta.json` (command, source revision, UTC date, claude version, parent and child pins, model usage, total cost, wall time, DataForSEO cost and request count summed from the run's manifests).
   - Every value comes from the process environment. The driver never reads `.env`. A runs it as `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <driver> --case <case>`.
2. `.claude/hooks/tests/fixtures/ia-spine/README.md` gets a `## Stage 2: phrases` section: inputs (the case business folders, the new Buffalo `geo-areas.md` files and `facts/market.yaml` regions, with sources), the recording layout, the capture command, the restart boundary, and the re-record trigger (SKILL.md, subroutines, settings, plan/cut scripts, fixture business folders, lists, model pin, DataForSEO command contracts).
3. `bun run hooks:typecheck` passes (or the tsconfig that covers `.claude/hooks/tests/**` — check `tsconfig.tests.json`), and `bun run lint` passes for the new file.
4. A no-launch check: run the driver with an injected `deps.launch` / `deps.draft`, or a `--help` path, only if the precedent has one. If neither exists, report the static checks only. Never launch `claude` or DataForSEO.

## 3. Read first

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts` (whole; the pattern to copy)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (exports used by the precedent; lines 61-73 strip replay tests)
- `.claude/workflow/scripts/lib/phase-capture.ts` (`captureStage`, `StageSpec`, `CaptureTarget`)
- `.claude/hooks/tests/ia-spine.test.ts` (the `saveLists()` helper and the stage 2 block: what files it reads under `phrases/<case>/`)
- `.claude/skills/arch-research-keywords/SKILL.md` and `subroutines/` (landed: inputs, outputs, run folder)
- `.claude/workspaces/website/blueprints/*.md` (the `keyword-research` phase, landed)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts` (new) and `.claude/hooks/tests/fixtures/ia-spine/README.md` (stage 2 section only). Prerequisites: U1, U2 and U3 landed. Shared test resource: the operator DataForSEO account and the model grant, used only by A's launches.

Run folder inside the consumer: `outputs.deliverable_dir` (`.spec/workspaces/website/deliverables/architecture/keywords/`), with answers in its `answers/`. The skill's log is at the `log_path` you set.

## 5. Do-not, reasons and exceptions

- Do not launch the driver for real, run `claude -p`, or run any DataForSEO command. Paid runs are bounded by the leaf grant, and A writes the count line before each one.
- Do not open, print or write `.env`.
- Do not edit `ia-spine.test.ts`, `stages.json` or any other fixture. Tests are locked after planning. A planned test that needs a different layout goes back to A as a mismatch.
- Do not change shared capture libraries (`phase-capture.ts`, `capture-shared.ts`). They are other spines' machinery. Compose them.
- Commit message: plain, no co-author line. It must end with a trailer block line `Test-Change: .claude/hooks/tests/fixtures/ia-spine/README.md added the stage 2 phrases section; no existing expectation changed`. The README is an existing fixture-path file.
- Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile`.
2. Read the precedent and `saveLists()`. Write the driver (criterion 1).
3. Write the README section (criterion 2).
4. Static checks (criterion 3) and the no-launch check (criterion 4). Commit.

Advisory size: 2 files, under 30 turns.

## 7. Commands

- `akrogon run-check --name u4-typecheck -- bunx tsc --noEmit -p tsconfig.tests.json` (report only errors in your file. Other files have known errors.)
- `akrogon run-check --name u4-lint -- bun run lint`

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, with `check <label>: <exit> <path>` lines cited. Return the commit id and the exact launch command A should run per case.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
