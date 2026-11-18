# Final-shape check D: test-proof-integrity

Slot D, main head `08e322db25`, 2026-11-18. Read-only. Scratch files deleted.

## F1 verify-relief

- X1 Conflict between pick 1 and pick 2. Pick 2's stated reason is that a consumer cannot edit `package.json`. Pick 1 removes every consumer-run instruction to run `framework:verify`. After pick 1 the remaining mentions are all scoped "from the framework repository" (`design-create-components/SKILL.md:203`, `design-create-mockup/SKILL.md:232`, `dev-build-astro/SKILL.md:494`, `meta-create-skill/SKILL.md:154`, `test-audit-technical-seo/SKILL.md:455`), and the one script that spawns verify runs it at the framework root (`run-satellite-update-replay.ts` `runAc11`, `cwd: ROOT`). The shape names no consumer flow that still runs the suite, so `TAMDOMA_VERIFY_JOBS` has no named user. Lock 3a asks for an owner and a failure that matters. Either name the flow that uses the knob, or the knob's only user is a framework developer, who can edit `package.json` once the pin is gone.
- X2 Trap if pick 2 stays: two things read the member lists from `package.json` script strings today. `contracts-verify.ts:893` walks `reachableScriptNames(scripts, 'framework:verify')`, and `verify-aliases.test.ts` `effectiveSteps` does the same for coverage. If `run-verify-stages.ts` holds the member list, both lose their source. If the lists stay in `framework:verify:cheap` and `:core`, a direct `bun run framework:verify:core` still starts every lane with no cap. The shape should say the lists stay in `package.json` as the one source, the runner reads them from there, and the direct script is not a capped entry.
- X3 Limit to state: the cap bounds lanes, not workers inside a lane. `hooks:selftest` keeps `--parallel=8` and `test:render-satellite` keeps `--parallel=4`. A limit of 1 still means 8 test workers. #633 reports the one-after-another run passing, so this is acceptable, but pick 3's check "no more than 2 members run at once" should not be read as a memory bound.

## F2 test-typecheck

- X4 Wrong on scope as written. "Every `.ts` under `.claude/hooks/` including `tests/` and fixture scripts" pulls in fixture data, not only scripts. My run of the hooks options with `types: ["bun"]` over `.claude/hooks/**` and `.claude/workflow/**`: exit 2, 695 errors in 128 files, 113 of the errors under `hooks/tests/fixtures/`. The 59 tracked `.ts` files there include recorded and synthetic site sources that tests judge as bytes: `fixtures/schema-spine/recordings/worker/output/site/src/utils/section-content.ts`, `fixtures/internal-gate-function/recordings/fidelity/project/src/utils/markdown.ts`, `fixtures/composition-spine/stage11-site/src/`, and a deliberately negative scanner input at `fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts`. A leaf told to fix whatever the program reports would edit recordings. The shape needs one line: fixture data trees are excluded, and only `fixtures/*/scripts/` is in the program.
- X5 Number to carry: the base count is 695 at this head with that scope, not 506. No objection to "whatever the program reports", but the plan should size waves from 695 less the excluded fixture data.

## F3 blind-consumer

- X6 Wrong on the facts: `.claude/hooks/tests/` is not only judges. Stripping the whole folder removes files that kept code and skill text depend on.
  - Skill text a session follows: `meta-create-extension/SKILL.md:122,153` and `subroutines/finalize/write-definition.md:58` run `bun .claude/hooks/tests/test-extension-verify-gates.ts`. `meta-create-blueprint/SKILL.md:278` reads `.claude/hooks/tests/context-loading-coverage.md`.
  - Kept code imports `hooks/tests/harness`: `workflow/scripts/capture-chain-evidence.ts:30`, `workflow/scripts/record-topic-ownership.ts:25`, `workflow/scripts/test-satellite-network-blueprint.ts:20-21`, and three skill fixtures (`admin-satellite-discard/test/fixture.ts:15,18`, `dev-render-satellite/test/text-gate-fixture.ts:13`, `test-audit-satellite-network/test/run-fixtures.ts:44`).
  - Package scripts run plain files there: `hooks:verify-libraries`, `hooks:verify-mojibake`, `test:satellite-network-paths`.
  
  This is the same defect the shape already rejects for `test/` and `fixtures/` by name. Correction: strip `.claude/hooks/tests/**/*.test.ts` and `.claude/hooks/tests/fixtures/`, and keep `harness/` and the plain scripts. Then line 19's `bunfig.toml` change is not needed, because the preload file stays.
- X7 Conflict inside F3: the list strips "every `*.test.*` file" while F1 pick 1 removes the only skill line that runs one (`content-weaver-contract.test.ts`). The two leaves have no declared dependency. If blind-capture-consumer lands first, a capture of `write-satellite-content` runs a missing file. State the order, or let the F3 plan grep skill text for `*.test.*` commands at its own base.

## F4 exit-cleanup

No objection.

## F5 test-path-args

No objection. Fact confirmed: `verify-aliases.test.ts:136-138` strips `./`, and lines 208-215 then count a bare hidden-directory arg as a covered file. One note for the leaf: `package.json` has zero bare args today, so the proof needs a fixture manifest for the broken case (lock 4a).

## F6 declared-argv

No objection.

## Split

- X8 "No dependency" is not true for two pairs: F1 before F3 (X7), and F2 with F3 if X6 is not taken, since F2 puts `harness/` under typecheck while F3 removes it from the consumer the same code runs in.
