# Leaf review D: workers-deploy

Slot D, 2026-11-21, framework main 32dda55826. Disagreements only. Evidence is from files read today.

## workers-dispatch-log / dispatch-log-facts

- W1. Design, `### Seed decision: forks/decision-794.md, Taken, whole` is empty in the draft.
  - Defect: the lock (What ships, Not in scope, Done when) has no home. Both corrections edit lines of it by quote.
  - Fix: paste the lock's `## Taken` there, or confirm the handoff command fills it.

- W2. Design, pick 1a against its correction and against Owned.
  - Defect: Taken 1a says the removal runs "at the start of its try". The correction says it runs before the action-kind check. On main the kind check is not inside any `try`, so the two texts name different places, and Owned lists only "the start of `runPrep`, `runReviewDeploy`, `runBringUp`, `runGoLive`".
  - Evidence: `deploy-core.ts` `requirePrepHandoff` and its three siblings each call `parseHandoff`, then check the kind, then halt `INVALID_HANDOFF`. Each action calls its `require*Handoff` on the line before its `try`. Nothing else calls `parseHandoff`.
  - Fix: say the correction wins, and name `parseHandoff` and the four `require*Handoff` functions in Owned.

- W3. Criterion 1, "with the context `contextFromHandoff` gives for that handoff".
  - Defect: "that handoff" is unclear. The cited pattern seeds a second, synthetic handoff (`skill`, `mode: "direct"`, `inputs: {}`), not the file the action receives. A test built that way proves the skill match only. It cannot show that the real handoff's units and route resolve.
  - Evidence: `dev-cf-pages-deploy/test/deploy-core.test.ts` `seedDeployDispatchContext`. `log-facts.ts` `logFactsContextForLogPath` builds the writer's context from the window's `handoff_path` file.
  - Fix: add "the seeded window's handoff is the same file the action is called with".

- W4. Criterion 1 names a test file and a test helper.
  - Fix: move the `seedDeployDispatchContext` reference to the design's Interpretation. The criterion keeps "a seeded declared-output window".

- W5. Design, "setup keeps its current lines, FAILED for a halt".
  - Defect: setup's current first line is the literal `DONE`. Read as written, a FAILED log would still start with `DONE`.
  - Evidence: `setup-core.ts` `writeDone` writes `DONE\n<lines>`. Buffalo's signed `writeSetupLog` writes `${outcome}\n${lines.join("\n")}\n`.
  - Fix: say the setup body's first line is the outcome word.

- W6. Proof commands leave out `bun run hooks:verify`.
  - Defect: a caller of the real `runPrep` sits outside both listed suites.
  - Evidence: `.claude/hooks/tests/csp-spine.test.ts` calls `runPrep` with `log_path` `prep.log`. The lock's own verification lists `hooks:verify`.
  - Fix: add it to the leaf's proof commands.

## bring-up-build-env / trigger-build-variables

- T1. Owned, "`setTriggerBuildVariables` gains a per-key secret form", with "any `CfRestClient` fake whose type no longer compiles".
  - Defect: a production caller in another skill is missing, and nothing would catch a break there. If the existing argument changes shape, that caller sends a malformed body at run time.
  - Evidence: `dev-build-emdash/scripts/run-upgrade.ts` calls `setTriggerBuildVariables(triggerUuid, { BUN_VERSION: installedBun })`. Its test fake in `dev-build-emdash/test/upgrade.test.ts` returns `{}` and ignores the arguments. `tsconfig.hooks.json` includes only `.claude/hooks` and `.claude/workflow`, so `hooks:typecheck` does not see skill scripts. Bun runs without a type check.
  - Fix: state that the existing two-argument call keeps its meaning (every key non-secret) and the secret form is added beside it. If the plan changes the shape instead, own `run-upgrade.ts` and add `bun run test:emdash-upgrade` and `bun run test:emdash-launch` to the proofs.

- T2. Pick 1a, "the prep dispatcher learns the input from SKILL.md and `emit-deploy-config.md`", has no done-criterion and no proof command.
  - Defect: the two files are owned, but no criterion would turn red if the input line were left out. The hook tests that read this skill's input manifest run outside the listed suite.
  - Evidence: `.claude/hooks/tests/validate-handoff-schema.test.ts` reads the `dev-cf-workers-deploy` `prep/emit-deploy-config` inputs. It runs under `bun run hooks:verify`.
  - Fix: add to criterion 1 "SKILL.md prep inputs and `emit-deploy-config.md` declare optional `build_env`", and add `bun run hooks:verify` to the proofs.

- T3. Exclusions miss two other producers of prep handoffs.
  - Defect: the draft lists setup's `writePrepHandoff` as not threaded, but not the EmDash lane's builders. On that lane `build_env` cannot be declared, so criterion 4's path is reachable only by a direct deploy-skill prep with `runtime: emdash`.
  - Evidence: `dev-build-emdash/scripts/launch-core.ts` (the prep handoff written with `prep.log`) and `dev-build-emdash/scripts/end-offer.ts` (`PrepHandoff` literal).
  - Fix: add both to Exclusions as not threaded.

- T4. Limits miss one effect of refusing `BUN_VERSION` everywhere.
  - Defect: on the static profile the framework does not own `BUN_VERSION`, so a static site has no way to set it on its trigger.
  - Evidence: static `runBringUp` sends only SITE through `setTriggerBuildEnvironment`. `assertEmdashTriggerVars` and `run-upgrade.ts` are the only `BUN_VERSION` writers.
  - Fix: add this to the limits stated in the finding line. No behavior change.

- T5. Criterion 1 leaves two list shapes to guess.
  - Defect: `build_env: []` and a repeated name are not covered.
  - Evidence: `projectConfigFromPrep` writes `liveness_routes` whenever the handoff carries it. `deploy-handoff.schema.json` already uses `uniqueItems` on `affected_files`.
  - Fix: say the schema sets `uniqueItems: true`, and `[]` is written as given and behaves as none.

## Checked and holding

- Criterion 2 of the build-variables leaf can be proven inside the leaf: the deploy suite already records real HTTP requests to `/builds/triggers/<uuid>/environment_variables` (`deploy-core.test.ts`, `emdash-profile.test.ts`), so the PATCH body and `is_secret` are observable.
- Every action test, EmDash included, lives in `deploy-core.test.ts`, so the dispatch-log leaf's owned test files are enough for criteria 1 to 3.
- `readLogFacts` and `contextFromHandoff` exist in `log-facts.ts` with the signatures the criteria assume.
