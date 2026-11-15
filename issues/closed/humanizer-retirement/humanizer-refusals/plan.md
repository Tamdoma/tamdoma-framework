# Plan: humanizer-refusals

Worktree `/home/ivan/.akrogon/worktrees/framework/humanizer-refusals`, base `cafcde718c`. Logs cited as `<label>` live under this leaf's `implementation/check-<label>-*.log` (read with `akrogon log <path>`).

## Read first

- `brief.md`, `design.md` (this folder). The design wins on any conflict.
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`.
- `learnings/LESSONS.md` line 206 (2026-10-08, a capture child can read the replay test inside its consumer). Used in D14, not as a rule.
- Changelog: `.claude/skills/cast-draft-changelog/scripts/{run-dry-run,run-changelog,atomic-write,humanizer-wrapper}.ts`, `scripts/lib/halt-codes.ts`, `SKILL.md`, `subroutines/validation/post-render.md`, `kit/quickref.md`, `test/run-fixtures.ts`.
- Validator: `.claude/skills/_shared/libraries/humanizer-validator/` (all), and its importers `.claude/skills/test-verify/scripts/{render-ready-core,proper-noun-core,check-writing-pages}.ts`.
- Audit: `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/{anti-ai-smell,source-citation-check}.md`, `subroutines/phases/whole-skill-analysis.md` (steps 19, 20), `SKILL.md` (row 285), `kit/INDEX.md`, `kit/fixtures/validation/INDEX.md`, `scripts/{check-analysis-completion,verify-analysis-completion,capture-analysis-validation}.ts`, `scripts/verify-validation-fixtures.py`, `kit/fixtures/recordings/pass-two-review-notes/README.md`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` lines 131 and 193.
- Contract: `.claude/skills/_shared/libraries/humanizer-contract/` (`SKILL.md` stays byte-identical).
- Session: `.claude/workflow/scripts/lib/session-trace.ts`, `.claude/workflow/scripts/session-trace-argv.test.ts`, `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (consumer env comes from `process.env`).

Gaps: none found.

## Decisions

- **D1** `runDryRun` drops the `runHumanizer` call and its import. `humanizer-wrapper.ts` is deleted. `halt-codes.ts` loses `humanizerBlocked` and `humanizerConfigHalt`. Preflight, proof reconciliation, claim sourcing, link checks and the atomic write are untouched. What still catches an assistant phrase: only the operator reading the unpublished draft (accepted in 2a).
- **D2** Changelog `SKILL.md` (description, `validation/post-render` row, step 5, checklist line 117), `post-render.md` (step 4, script owners) and `quickref.md` (Humanizer row) lose every humanizer step and halt code. No replacement instruction is added. The `SKILL.md` steps are renumbered so "steps 1-6" stays correct.
- **D3** The validator library keeps `scripts/lib/{markdown-body,paragraph-splitter,skip-marker,types}.ts` byte-unchanged, including the now-unused rule types in `types.ts`, so the diff stays deletions only. Everything else under the library except `SKILL.md` and `INDEX.md` is deleted: `run-validator.ts`, `rule-runner.ts`, `validator-core.ts`, `rule-loader.ts`, `report-emitter.ts`, `kit/` (rules and fixtures), `collect-all.test.ts`, `verify-validator-fixtures.ts`, `verify-rule-consistency.ts`.
- **D4** The library `SKILL.md` keeps its frontmatter keys and rewrites the description and body to describe the four kept text-reading parts and their importer (test-verify). `INDEX.md` becomes a table of the four kept files and what each provides. No runner, exit codes or rule table.
- **D5** `package.json` loses `validators:verify-fixtures` and `validators:rule-consistency` and their entries in `framework:verify:rest-b` and `rest-d`. `scratch-writer-isolation.test.ts` loses the `run-validator.ts --stdin` and `humanizer-wrapper.ts` cases. `context-loading-coverage.md` is regenerated with `bun .claude/hooks/tests/scan-context-loading.ts` and committed only if it changes.
- **D6** `anti-ai-smell.md` becomes the advisory pass-2 note step only. Its frontmatter outputs list only the two notes. The hard-fail sentence, rule loader, severity table, pass-1 result file, finding-code union, HALT and pass-1 checklist lines go. The note contract stays (frontmatter `report_sha256`, then located concerns with rewrites or an explicit no-concerns conclusion). It may point to the humanizer contract rules as advice on what to look for. History notes about removed behavior are deleted, since docs state current behavior.
- **D7** Backlink `SKILL.md` row 285 says the step writes advisory pass-2 notes and blocks nothing. `whole-skill-analysis.md` step 19 writes only the two notes. The step 20 checklist names the two `source-citation` result files. `kit/INDEX.md` keeps the `humanizer-contract` row. Blueprint line 131 stays a step name. Line 193 says the citation check has cleared, the notes exist, and `check-analysis-completion.ts` exits 0.
- **D8** `check-analysis-completion.ts`: `RESULT_STEMS = ["source-citation"]`, with the header comment updated. Old recordings that still carry a pass-1 file pass, because the gate reads only named stems.
- **D9** `verify-validation-fixtures.py` removes `HUMANIZER_RULE_ROOT`, `parse_frontmatter`, `detection_section`, `terms_from_detection_list`, `load_humanizer_rules`, `HUMANIZER_RULES`, `density_match` and `anti_failures`. Today the source-citation `UNSUPPORTED_CLAIM` scan (fixture `07-vague-attribution-no-resolution`) borrows the vague-attribution rule's detection terms. It keeps working from a checker-owned constant `SOURCE_STATEMENT_PHRASES` holding the ten real phrases the loader yields today: `experts argue`, `industry observers`, `studies show`, `many sources note`, `a recent survey found`, `industry reports`, `observers have cited`, `some critics argue`, `several sources`, `several publications`. The loader's four stray tokens (`kit`, `patent-reference`, `index.md`, `data-studies`) match no fixture and are dropped. The checker compares records exactly, so any changed record would go red. `verify_case` runs `source_failures` for every case and adds `disavow_contract_failures` for source-citation cases. That proves the kept `anti-ai-smell/01-clean-both-reports` seed is citation-clean, which the capture relies on (`source_failures` returns `[]` on it today).
- **D10** Fixtures `anti-ai-smell/02` to `09` are deleted as false expectations after 2a. The `01-clean-both-reports` report bytes stay, because the recording binds them by `report_sha256`. Its `INDEX.md` coverage line, the root `validation/INDEX.md` row and the intro lose the pass-1 and anti-ai-smell-validator wording. Its `expected.json` stays.
- **D11** Humanizer contract: the nine pass-1 rule files and `INDEX.md` set `severity: advisory`, `binds_to_pass: 2` and `blocks_phase: false`, the shape `filler-substitutions` already has. Body text loses "hard-fail", "blocks", density caps used as gates, and the "Failure fixtures" pointers, including the `formulaic-sentences` pointers to `10`-`12`. Detection lists and failure-mode text stay as advice. `two-pass-audit.md`, `caveat.md` and `exceptions.md` lose blocking wording. `filler-substitutions.md` changes only where it says something blocks. `SKILL.md` is not touched.
- **D12** `session-trace.ts`: `SkillLaunch` gains `maxBudgetUsd?: string`. `buildArgv` pushes `--max-budget-usd <value>` after the prompt only when it is set. It is a string so `1.50` reaches argv as written. New exports: `type SessionCost = { known: true; subtype: string; total_cost_usd: number } | { known: false }`, `class SessionExitError extends Error` with `exitCode: number`, `timedOut: boolean` and `cost: SessionCost`, and a pure `sessionExitError(run: { stdout: string; stderr: string; exitCode: number; timedOut: boolean }): SessionExitError`. The done path replaces both throws with one `if (timedOut || exitCode !== 0) throw sessionExitError(...)`. The cost is known only when stdout parses to an object with a string `subtype` and a number `total_cost_usd`. Parsing tries the whole stdout, then the last non-empty line, the same rule `parseSessionId` uses, through one shared parse helper. No result file is written on failure. The error carries the cost to every caller.
- **D13** `capture-analysis-validation.ts`: `LAUNCH` gains `maxBudgetUsd: '1.50'`. `ARTIFACTS`, the `verifyArtifacts` stem loop and the prompt drop the pass-1 files ("all four analysis JSON" becomes the two source-citation files). The prompt line naming `humanizer-contract/INDEX.md` calls it advisory reading for the notes. The header comment and `meta.json` `launch` add the budget. Receipt argv is `buildArgv({ consumer: CONSUMER, prompt, ...LAUNCH })`, computed once. It is pure, with the same input as the launch. A `try/finally` around launch and verification writes the receipt before `consumer.dispose()`, to `<ROOT>/.temp/capture-analysis-validation/receipt-<iso>.json`. The receipt holds:
  - `argv`
  - `launched`: whether `launchSkillSession` was called
  - `outcome`: `completed`, `cap-stop` or `failed`
  - `subtype` and `total_cost_usd`: from `SessionExitError.cost`, or on success from `<CONSUMER>/.temp/hook-capture/result-<session>.json`, otherwise `"unknown"`
  - `artifact_check`: `pass`, `fail: <message>` or `not-run`
  - `error`

  It prints `capture: receipt <path>`. The recording is overwritten only after `verifyArtifacts` passes, as today. No other prompt change (grant `stop_line`).
- **D14** The capture prompt is not changed to hide the replay test from the child, because the grant `stop_line` forbids prompt changes beyond the text change. Instead, after a completed session, the implementer scans `transcript-parent.jsonl` for reads of `verify-analysis-completion.ts`, `check-analysis-completion.ts` or `kit/fixtures/recordings/` and reports any hit (LESSONS line 206).
- **D15** Before the paid run, the implementer rehearses the capture's failure path with no model call. A fake `claude` prints `{"type":"result","subtype":"error_max_budget_usd","is_error":true,"total_cost_usd":0.15,"session_id":"rehearsal"}` and exits 1. The capture runs as `/usr/bin/bun <capture>` with `PATH` set to the fake's folder plus folders proven to hold no real `claude` (`PATH=<that> which -a claude` lists only the fake). The real CLI lives under `~/.local/share/mise/`, so those folders stay off that `PATH`. The rehearsal reaches no paid session, so it does not count against the grant bound. It builds the same fixed consumer and re-sets the trust entry the grant already covers. Expected: the receipt prints with `--max-budget-usd 1.50` in argv, `outcome: cap-stop` and cost 0.15, and the recording is unchanged. If the fake cannot be proven to shadow the real CLI, the rehearsal is skipped and the report says so.
- **D16** The recording `README.md` is updated to the two-note, two-citation-file layout only in outcome A (new recording committed). In outcomes B and C the recording folder stays as committed, README included.
- **D17** Brief and design conflict check: none found. D's held dissent (land unproven on any outcome) is not adopted. Outcome C stops the leaf `failed`, as the brief and design state.

## Credentials

The design names no credential variable, and `akrogon status humanizer-refusals` prints no `Missing:` line. The paid run uses the operator's claude login under grant 1 (`readiness.yaml`).

## Grant and count lines

Grant 1 (`readiness.yaml` `grants[0]`). Bound: at most 1 capture invocation reaching a paid session. Prior use from this leaf's earlier artifacts: 0. This plan is the first artifact, and plan.synthesis launched nothing. The implementer writes the count line in `implementation/report.md` before the launch and completes it after.

## Waves

The run is not serial-solo, because wave 1 holds three units.

### Wave 1

- **U1 changelog** owns `.claude/skills/cast-draft-changelog/**` except `test/run-fixtures.ts`, which A already committed. D1, D2. No shared test resource and no prerequisite.
- **U2 validator library** owns `.claude/skills/_shared/libraries/humanizer-validator/**`, `package.json`, `.claude/hooks/tests/scratch-writer-isolation.test.ts` and `.claude/hooks/tests/context-loading-coverage.md`. Its commit carries a `Test-Change` trailer naming the two removed cases and why. D3, D4, D5. No prerequisite.
- **U3 audit side** owns:
  - `.claude/skills/test-audit-backlink-portfolio/**`, except `scripts/capture-analysis-validation.ts`, `scripts/verify-analysis-completion.ts` and `kit/fixtures/recordings/**`
  - `.claude/skills/_shared/libraries/humanizer-contract/**`, except `SKILL.md`
  - `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`

  D6 to D11. No prerequisite.

### Wave 2

- **U4 session and capture code** owns `.claude/workflow/scripts/lib/session-trace.ts` and `.claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`. D12, D13. It depends on none of the wave 1 units. It sits in wave 2 only because a wave holds at most 3 units.

### Wave 3: A inline, after U1 to U4 are committed and every criterion 1 to 4 proof is green

- **U5 paid capture** owns `kit/fixtures/recordings/pass-two-review-notes/**` and the receipt under `.temp/`. Shared test resources: the operator's claude login and the fixed consumer path. Needs U1 to U4. Steps: D15 rehearsal, clean-tree check, count line, then one `akrogon run-check --name c5-capture -- bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`, then the outcome steps under criterion 5. D14, D16.

### Checklist

- [ ] U1, U2 and U3 committed, and these are green:
  - `bun run test:cast-draft-changelog`
  - `bun test --isolate ./.claude/hooks/tests/humanizer-retirement.test.ts`
  - `bun run test:proper-noun-consistency`
  - `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts ./.claude/hooks/tests/scratch-writer-isolation.test.ts`
  - `bun run hooks:verify-libraries`
  - `bun run test:backlink-validation-fixtures`
  - `bun run test:backlink-analysis-completion`
  - `bun run test:backlink-audit-spine`
- [ ] U4 committed. `bun test --isolate ./.claude/workflow/scripts/session-trace-argv.test.ts` is green. The capture typechecks with `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`.
- [ ] `git diff --exit-code cafcde718c -- .claude/skills/_shared/libraries/humanizer-contract/SKILL.md` exits 0 (4a).
- [ ] The configured `cheap` check is green before the paid run.
- [ ] The U5 outcome is recorded in `implementation/report.md`.

Docs affected, one line each:
- `.claude/skills/cast-draft-changelog/SKILL.md`, `subroutines/validation/post-render.md`, `kit/quickref.md`: humanizer step and halt codes removed.
- `.claude/skills/_shared/libraries/humanizer-validator/SKILL.md`, `INDEX.md`: describe the kept text-reading parts only.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md`: advisory notes only.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md`, `subroutines/phases/whole-skill-analysis.md`, `kit/INDEX.md`, `kit/fixtures/validation/INDEX.md`, `kit/fixtures/validation/anti-ai-smell/01-clean-both-reports/INDEX.md`: pass-1 file and blocking wording removed.
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` lines 131, 193: the clearing promise names the citation check and notes.
- `.claude/skills/_shared/libraries/humanizer-contract/{INDEX,two-pass-audit,caveat,exceptions}.md` and `rules/*.md`: advisory wording, no blocking severity.
- `kit/fixtures/recordings/pass-two-review-notes/README.md`: outcome A only.
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated if the scan changes it.

## Criteria, observations and tests

A committed all new and changed tests on the leaf branch before any product code: `c7074ba13d` test(humanizer-refusals): reproduce the retired humanizer refusals and the capped session cost.

### Criterion 1: the changelog accepts formerly refused prose and keeps its refusals

- **Boundary:** `runDryRun`, and `runChangelog` in write mode through `atomicWrite`, over a real git fixture workspace.
- **Before:** a sourced draft holding `As an AI language model`, or one em dash with `enhanced` in a short body, halts `HUMANIZER_BLOCKED`.
- **After:** both paths render and write that draft. Unsourced claims still halt `UNSOURCED_CLAIM` and malformed links still halt `MALFORMED_LINK`, on the dry run (existing cases) and on the write path (new cases).
- **Product failure caught:** the retired refusal still firing, or its removal also dropping a kept refusal.
- **Tests:** `test/run-fixtures.ts`:
  - New: `FORMER_CHATBOT_PHRASE_{DRY_RUN,WRITE}_PASS`, `FORMER_SHORT_BODY_DASH_{DRY_RUN,WRITE}_PASS`, `WRITE_UNSOURCED_CLAIM_FAIL`, `WRITE_MALFORMED_LINK_FAIL`.
  - Kept: `UNSOURCED_CLAIM_FAIL`, `MALFORMED_LINK_FAIL`, `NON_CANONICAL_LINK_FAIL`.
  - Removed as false expectations after 2a: `HUMANIZER_FAIL`, `HUMANIZER_ENVELOPE_BODY_ONLY`, `HUMANIZER_TEMP_FILE_CLEANUP`, and the wrapper import.
  - Text half: `humanizer-retirement.test.ts` "no file in cast-draft-changelog mentions the humanizer".
- **Commands:** `bun run test:cast-draft-changelog` and `bun test --isolate ./.claude/hooks/tests/humanizer-retirement.test.ts`. Size: seconds. Rerun trigger: any change under `cast-draft-changelog/scripts/`.
- **Red at planning:**
  - `c1-red-changelog`: exit 1, `code: "HUMANIZER_BLOCKED"` at `runHumanizer`, called from `formerlyRefusedProseCases`.
  - `c1-red-dash-only` (phrase case removed): exit 1, `HUMANIZER_BLOCKED` on the dash draft.
  - `c1-green-probe` (wrapper call removed): exit 0, all new cases PASS.
  - `c123-red-retirement-text`: exit 1 for the text half.
- **Conditions:**
  - (a) Still refuses an unsourced claim. D1 removes a call that runs after the link check, so it cannot reach the sourcing throws. With both sourcing layers broken, the write-path case goes red (`c1-break-both-sourcing-layers`: exit 1, `FAIL WRITE_UNSOURCED_CLAIM_FAIL`). Breaking only `assertClaimsSourced` (`c1-break-sourcing`) or only the render throw (`c1-break-render-sourcing`) stays green, because either layer alone catches a bare claim. These greens are recorded so nobody reads them as a gap.
  - (b) Still refuses a bad link: `c1-break-malformed-link` exits 1 (the write case gets `NON_CANONICAL_LINK`).
  - (c) The write path accepts: the write cases run `runChangelog` in mode `write` and read the written file.

### Criterion 2: test-verify runs on the kept parts and no deleted name remains

- **Boundary:** the three test-verify importers loading the kept files, plus the repo's package scripts, hooks, tests and skill text.
- **Before:** the library holds the runner, rules and fixtures, and nine files name them.
- **After:** only the four kept `.ts` files plus `SKILL.md` and `INDEX.md` remain, and no non-fixture file names a deleted file.
- **Product failure caught:** deleting a part test-verify imports, or leaving a dangling script, hook case or doc pointer.
- **Tests:**
  - Existing: `check-writing-pages.test.ts` (loads `check-writing-pages.ts`, `render-ready-core.ts` and `proper-noun-core.ts`) and `test:proper-noun-consistency`.
  - New, in `humanizer-retirement.test.ts`: "validator library holds only its kept parts", and "no package script, test, hook or skill text names a deleted validator file". The scan covers `package.json` and `.claude/{hooks,skills,workflow}/**` text files outside `fixtures/` and `recordings/`.
- **Commands:** `bun run test:proper-noun-consistency`, `bun test --isolate ./.claude/hooks/tests/check-writing-pages.test.ts`, `bun test --isolate ./.claude/hooks/tests/humanizer-retirement.test.ts`, `bun run hooks:verify-libraries`. Size: seconds. Rerun trigger: any change under `humanizer-validator/` or `test-verify/scripts/`.
- **Red at planning:** `c123-red-retirement-text` exits 1, with both validator cases failing. The current offenders are exactly the files U1 and U2 change, with no false positive.
- **Conditions:** the kept parts still run. D3 keeps them byte-unchanged, and deleting a kept part goes red: `c2-break-kept-part-proper-noun` exits 1 (`Cannot find module './skip-marker'`), and `c2-break-kept-part-writing-pages` exits 1 (`Cannot find module .../markdown-body`). Base green: `base-test:proper-noun-consistency`, `base-unit-tests` and `base-hooks:verify-libraries` exit 0.

### Criterion 3: the audit fails no report on a prose tell, and the gate and checker keep citation failures

- **Boundaries:** the instruction text files, `check-analysis-completion.ts` over a run root, and `verify-validation-fixtures.py` over the fixture corpus.
- **Before:** the text orders a hard fail and a pass-1 file, the gate fails a run root with no pass-1 file, and the checker loads nine rules.
- **After:** the text names no pass-1 file or prose-tell code. The gate passes a run root holding only notes and citation results, and still fails a citation result that is missing, failing, empty, malformed or mismatched. The checker loads no humanizer rule and still fails citation misses.
- **Product failure caught:** the refusal coming back as an instruction, a gate demanding a file nobody writes, or a checker that stops failing citation misses.
- **Tests:**
  - `verify-analysis-completion.ts` (Test-Change): the seeds drop the pass-1 files, so the clean case is a run root with no pass-1 file. The chatbot finding case and the pass-1 mutations go. The fail-status, empty-result and sha-mismatch cases now target the citation files.
  - `backlink-audit-spine.test.ts` (Test-Change): the completion-check break corrupts `analysis/source-citation-team.json`.
  - `humanizer-retirement.test.ts`: the backlink block.
  - Existing citation fixtures in `test:backlink-validation-fixtures`: `02`, `03`, and also `04`-`07`, `12`, `14`.
- **Commands:** `bun run test:backlink-analysis-completion`, `bun run test:backlink-audit-spine`, `bun run test:backlink-validation-fixtures`, `bun test --isolate ./.claude/hooks/tests/humanizer-retirement.test.ts`. Size: seconds. Rerun trigger: any change to `check-analysis-completion.ts`, `verify-validation-fixtures.py`, the validation fixtures or the named text.
- **Red at planning:**
  - `c3-red-completion-gate`: exit 1, `FAIL missing: analysis/validation-pass-1-team.json` and `-client.json`.
  - `c123-red-retirement-text`: exit 1 for the backlink block.
  - Probe with D8: `c3-gate-probe-green` and `c3-spine-probe-green` exit 0.
- **Conditions:**
  - (a) Still fails a missing or mismatched source-citation result. With `RESULT_STEMS = []`, `c3-break-gate-no-citation` exits 1 (the citation finding, fail-status, missing, empty, malformed and sha-mismatch cases fail). `c3-break-spine-no-citation` exits 1 (`completion-check stage ... goes red` fails).
  - (b) The checker still fails a citation miss. With the `MISSING_KEY` scan disabled, `c3-break-checker-citation-miss` exits 1 on `02-team-citation-miss` and `03-client-citation-miss`.
  - (c) Without loading humanizer rules: the retirement test asserts the checker has no `humanizer` text. D9's constant keeps fixture `07` exact, because the checker compares records exactly and a changed phrase set goes red there.

### Criterion 4: budget argv, and a failed session hands its cost to the caller

- **Boundary:** `buildArgv`; `launchSkillSessionAsync` spawning a fake `claude` on `PATH` (a real process with a real exit code and a real stdout file); `sessionExitError` for the timeout path.
- **Before:** no budget field, and a non-zero exit throws a plain `Error` with stderr only.
- **After:** D12.
- **Product failure caught:** a capped run whose cost is lost, or an unknown cost reported as a number.
- **Tests:** `session-trace-argv.test.ts` (Test-Change) adds "buildArgv budget" (two cases) and "launchSkillSessionAsync non-zero exit" (three cases). The existing exact-argv default test proves a launch without a budget builds the same argv as today.
- **Command:** `bun test --isolate ./.claude/workflow/scripts/session-trace-argv.test.ts`. Size: seconds. Rerun trigger: any change to `session-trace.ts`.
- **Red at planning:** `c4-red-session-trace` exits 1 (`Export named 'SessionExitError' not found`). A throwaway sketch of D12, since discarded, passed all 8 cases (`c4-sketch-green`).
- **Conditions,** each shown red on the sketch:
  - Budget flag dropped: `c4-break-no-budget-flag`, the budget case fails.
  - Flag pushed with no budget set: `c4-break-budget-always`, the default exact-argv, skipPermissions-false and no-budget cases fail.
  - Cost dropped: `c4-break-cost-dropped`, the cap-stop case fails.
  - Unknown cost reported as a number: `c4-break-unknown-as-number`, the no-JSON and timeout cases fail.
  - Today's plain errors: `c4-break-plain-error-as-today`, both spawn cases fail.
  - A timeout through the real spawn is not run, because the deadline is 30 minutes. Traced reason: D12 routes the timeout and the non-zero exit through one `sessionExitError` call, so the pure-function case covers the only code a timeout adds.

### Criterion 5: one capped paid capture with a receipt

- **Boundary:** the real `claude -p` session launched by `capture-analysis-validation.ts` in the acceptance consumer built from committed HEAD. Its recording is replayed by the real consumers, `verify-analysis-completion.ts` running `check-analysis-completion.ts`.
- **Model-facing inputs:** the capture prompt (D13), `anti-ai-smell.md`, `source-citation-check.md`, `humanizer-contract/INDEX.md` and the rule files it points to, `libraries/citation-resolver-contract.md`, the `kit/` indexes, and the seed reports `anti-ai-smell/01-clean-both-reports/report-{team,client}.md`. Model `claude-sonnet-5-5`, effort `medium`, `--max-budget-usd 1.50`, tools Read, Write, Glob, Grep and Bash.
- **Recording:** `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pass-two-review-notes/` (`run-artifacts/`, `input/`, `session.json`, `meta.json`, `transcript-parent.jsonl`).
- **Command:** `akrogon run-check --name c5-capture -- bun .claude/skills/test-audit-backlink-portfolio/scripts/capture-analysis-validation.ts`, run once. Size: minutes, with a 30-minute session deadline. Rerun trigger: a change to any model-facing input. No paid rerun without new operator approval.
- **Restart boundaries:** a failure before the session spawns (consumer build refused on a dirty tree, typecheck failure, rehearsal failure) can be fixed and the run restarted, because no paid session was reached. Once `capture: launching validation session` prints, the one launch is spent, whatever happens next. No restart.
- **Before every outcome:** the receipt path is printed, and the file holds the argv with `--max-budget-usd 1.50` plus the subtype and cost, or `unknown`.
- **Outcome A** (completed, artifact check passes): commit the new recording and the D16 README. `bun run test:backlink-analysis-completion` is green on it, and the D14 scan is reported. The report says this shows the agent finishes the anti-ai-smell step on the new text over a seed report with no tell. It does not show that a report holding a tell is no longer failed. Criterion 3 shows that.
- **Outcome B** (`subtype: error_max_budget_usd`): `git status --porcelain -- <recording>` is empty. The report gives the cost and states that the audit agent's behavior on the new text is unproven. The leaf lands.
- **Outcome C** (anything else): the recording is unchanged, as in B. The report gives the cost or unknown, then A runs `akrogon phase humanizer-refusals failed --reason "<outcome; receipt path>" --slot A`.
- **Condition, no paid retry in any outcome:** one invocation. The count line written before it is the guard.
- **Condition, a receipt before exit on every path:** D13's `finally` runs before `dispose()`. The D15 rehearsal shows the cap-stop path writes it with no model call.

## Open limitation

Whole-route agent behavior on the new step 19 is not re-proven (design, recorded outputs). The spine recordings keep their old pass-1 files, which no checker reads after D8.
