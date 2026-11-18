# Brief U5: reads capture driver and session launch options

## 1. Goal

Write the recording driver that A will run to record one real `arch-extract-competition-data` run per case in the operator's Chrome, and the two launch options it needs. You never launch it for real. Plan decisions D15, N3, plus the stage 3 table row and README section.

## 2. Acceptance criteria

1. `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --help` prints usage and exits 0.
2. A no-launch check (`runCase` with stubbed `deps.draft` and `deps.launch`, as `capture-phrases.ts` allows) builds the consumer, stages the case's phrases and business folder, passes `chrome: true` and `timeoutMs: 7_200_000` to the launch, and records nothing into the fixture tree. Write it as a throwaway script under `$TMPDIR`, run it once, paste its output, delete it. It is not committed.
3. `buildArgv({..., chrome: true})` contains `--chrome`; without `chrome` the argv is unchanged; `runSession` uses `timeoutMs` when given, else `SESSION_TIMEOUT_MS`.
4. `bun run hooks:typecheck` and `bun run lint` pass, and these existing suites still pass: `bun test --isolate ./.claude/hooks/tests/session-trace.test.ts` if it exists (find the tests that import `session-trace` with grep and run those).
5. The planned case `stages.json lists the reads stage as real (criterion 7)` in `ia-spine.test.ts` passes.

## 3. Read first

- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts` (the pattern: copy its structure)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` (`captureStage`, `record`, `applySessionEnv`, `CONSUMER_TOKEN`, `PARENT`)
- `.claude/workflow/scripts/lib/phase-capture.ts:266-356`, `.claude/workflow/scripts/lib/session-trace.ts:1-200`
- `.claude/hooks/posttool/dispatch-costs.ts:23` (capture file naming `<event>-<id>.json` under `<consumer>/.temp/hook-capture/`)
- `.claude/hooks/tests/ia-spine.test.ts` stage 3 (the `reads/<case>/` layout the tests read: `run/reads-plan.yaml`, `run/reads/`, `run/report.yaml`, `session/transcript-child.jsonl`, `session/captures/pretool-browser.json`)
- `.claude/hooks/tests/fixtures/ia-spine/README.md`, `stages.json`
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts` (new), `.claude/workflow/scripts/lib/session-trace.ts`, `.claude/hooks/tests/fixtures/ia-spine/README.md` (stage 3 section), `.claude/hooks/tests/fixtures/ia-spine/stages.json` (stage 3 row). Prerequisite: U3 landed (skill, phase name). No shared test resource; you make no live launch.

session-trace (N3): `SkillLaunch` gains `chrome?: boolean` (`buildArgv` adds `--chrome`) and `timeoutMs?: number` (the session deadline for that run, replacing `SESSION_TIMEOUT_MS`). Nothing else changes; existing callers are unaffected.

capture-reads.ts `--case buffalo|buffalo-rerun|national|ecommerce [--evidence-root <dir>] [--help]`:
- Case table: `buffalo` and `buffalo-rerun` use blueprint `local-business-website`, business `fixtures/ia-spine/buffalo/business`, phrases `fixtures/ia-spine/phrases/buffalo/run/phrases.yaml`; `national` and `ecommerce` use their blueprints, `fixtures/ia-spine/<case>/business` and `phrases/<case>/run/phrases.yaml`.
- SKILL `arch-extract-competition-data`, PHASE `competition-research`, run folder `.spec/workspaces/website/deliverables/architecture/competition`, keywords phrases staged at `.spec/workspaces/website/deliverables/architecture/keywords/phrases.yaml`, business at `.spec/shared/business`, log at `.spec/workspaces/website/logs/architecture/<skill>/<date>-<case>-competition-research.md`.
- STRIP_RELS as in capture-phrases (fixture tree and `ia-spine.test.ts` removed from the consumer, lesson 206). Never seed reads: every run starts empty.
- `captureStage(consumer, target, spec, {...deps, launch: deps.launch ?? ((l) => launchSkillSession({...l, chrome: true, timeoutMs: 7_200_000}))})`. Check how `captureStage` passes `deps.launch` and wrap accordingly.
- No credentials needed (no DataForSEO).
- On success copy into `fixtures/ia-spine/reads/<case>/`: `run/` = `reads-plan.yaml`, `reads/`, `report.yaml` and the log as `log.md` (through `record()` so consumer paths are tokenized); `session/` = child transcript `transcript-child.jsonl`, the Skill pretool/posttool/subagentstop captures, handoff, claude result, draft report, operator values, session.json (as capture-phrases); plus `session/captures/pretool-browser.json` = the first `pretool-browser-*.json` capture (by mtime) whose `agent_type` is `arch-competition-reader`, through `record()`; fail loudly when none exists.
- `meta.json`: case, capture command, source revision, recorded_at, claude version, workspace, blueprint, phase, skill, parent and child pins, session id, model usage, total cost, wall ms, and `google_page_loads` = count of `navigate` items across all `mcp__claude-in-chrome__browser_batch` and `mcp__claude-in-chrome__navigate` tool_use blocks in the child transcript.
- On failure keep the partial run under the evidence root as capture-phrases does; never write a partial recording into the fixture tree.
- Usage line names the run order: national, ecommerce, then buffalo and buffalo-rerun back to back.

stages.json: append `{n: 3, name: "reads", mode: "real", provenance: "competition-read-skill: plan-reads.ts and report-reads.ts run real on the saved reads of one arch-extract-competition-data run per case in the operator's Chrome (reads/<case>/, recorded by scripts/capture-reads.ts), two back-to-back Buffalo runs for stability; save-page.ts runs on hand-written page outputs for the footer, CAPTCHA and targeted cases"}`.

README: a stage 3 section in the style of stages 1-2: inputs, recordings layout, capture command and order, restart boundary (one case; a CAPTCHA ends the attempt and a new attempt waits for the operator), rerun triggers (SKILL.md, subroutines, agent.md, scripts, keyword settings limits and `language_code`, the case phrases.yaml, the hook, the model pin, claude-in-chrome, Google).

## 5. Do-not, reasons and exceptions

- Never run a real launch, open Chrome or contact Google or a model: live runs are A's, counted against a grant.
- Do not edit tests or other units' files. A wrong planned test is a mismatch you return.
- Do not change `captureStage`, `phase-capture.ts` or `capture-shared.ts`: shared by other spines. Exception: a revised brief from A if `deps.launch` cannot carry the options.
- No fallbacks or broad try/catch beyond the capture-phrases failure-evidence pattern.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" bun install --frozen-lockfile --backend=copyfile`.
2. session-trace options (criterion 3).
3. capture-reads.ts (criteria 1-2).
4. stages.json row and README (criterion 5).
5. Run section 7; commit only owned paths: `feat: add reads capture driver`.

Advisory size: 4 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name u5-help -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --help`
- `akrogon run-check --name u5-stub -- bun $TMPDIR/<your stub script>`
- `akrogon run-check --name u5-stage-table -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "reads stage as real"`
- `akrogon run-check --name u5-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u5-lint -- bun run lint`
- the existing tests importing session-trace (find with `grep -rl "session-trace" .claude --include=*.test.ts`)

## 8. Done-when, evidence and report

Done when criteria 1-5 pass and one commit holds only owned paths. Paste each `check <label>: <exit> <path>` line with a short excerpt; read logs with `akrogon log <path>`. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
