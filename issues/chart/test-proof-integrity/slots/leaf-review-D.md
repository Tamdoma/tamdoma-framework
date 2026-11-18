# Leaf review D: test-proof-integrity

Slot D, main head `d5f0d61912`, 2026-11-18. Read-only. Disagreements only.

## client-skill-verify

No objection.

## verify-lane-limit

- V1 `brief.md:15` (criterion 3) and `design.md:19-20`. The criterion says a switch from `--parallel` to `--sequential` turns no test red, but the owned list names two test files. Eight test files read `framework:verify:core` or `:cheap` at head (`git grep -lE "framework:verify:(core|cheap)" -- '.claude/**/*.ts'`): `playback-lane.test.ts`, `run-with-root-state-guard.test.ts`, `scratch-root-inventory.test.ts`, `skills-typecheck-switch.test.ts`, `verify-aliases.test.ts`, `browser-owner.test.ts`, `promotion-map.test.ts`, `playback-launch-failure.test.ts`. The implementer cannot meet the criterion if any of the other six pins the runner form. Rewrite `design.md:19` Owned: "any test among the eight files that read `framework:verify:core` or `:cheap` whose assertion depends on the runner flag, named by the plan at base".
- V2 `brief.md:15`. "Dropping a lane still does" rests on existing tests with no recorded basis. Rewrite the proof: "lane drops stay red through `verify-aliases.test.ts` tests 'framework:verify closure preserves fast steps, base verify files and base verify names' and 'a tracked test file new since the base and run by no verify step is named unless listed', which stay".
- V3 `brief.md:13`. Nothing says what an invalid `TAMDOMA_VERIFY_JOBS` does (`0`, `abc`, `-1`). Silently treating it as unset would start all lanes on the host that set a limit. Add to criterion 1: "a value that is not a positive integer stops the run before any lane starts, naming the variable and the value".

## hook-tests-typecheck

- T1 `brief.md:13` (criterion 1). "`.claude/hooks/tests/**/*.ts` ... in its program" includes the fixture data that binding decision 1 excludes. Rewrite: "with every `.ts` under `.claude/hooks/tests/` outside fixture data trees, and `.claude/hooks/tests/fixtures/*/scripts/*.ts`, in its program".
- T2 `brief.md:14` (criterion 2). "Rejects a key the boundary schema does not define" needs a TypeScript type of the boundary schema, and none exists. The only site type is the narrowed view at `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:136`, which is outside the owned files, and no generated type for `satellite-network-config` exists (grep at head finds only tests and the harness). Writing one by hand adds a second copy of the schema. Rewrite: "`satelliteConfigFixture` accepts the schema-complete site objects its callers pass, with no cast at the `orchestrator-wrapper.test.ts` call sites". If the stricter half stays, add the type's home to Owned.
- T3 `design.md:22`. One more reader of the deleted script name exists: `.claude/hooks/tests/hooks-verify-chain.test.ts:50` lists `'hooks:typecheck:state-fixtures'`. Add it to the named consumers.
- T4 `brief.md:13` proof. `framework:verify:cheap` runs `hooks:typecheck` but not the hook tests the leaf edits. `hooks:selftest` is a core member. A type fix that changes test data can turn a test red without cheap seeing it. Rewrite the proof: "`bun run hooks:typecheck` and `bun run hooks:selftest` pass".

## blind-capture-consumer

- B1 `brief.md:16` (criterion 2) and `design.md:10`. "Each builder refuses a destination that already holds files" is wrong for `createAcceptanceConsumer`. It builds into one fixed path and clears it first (`context-acceptance-consumer.ts`, function `createAcceptanceConsumer`: `fs.rmSync(consumerRoot, { recursive: true, force: true })` before `git archive`). About 30 callers rebuild there on every run. A refusal makes each second run fail, and the stale-file hazard B probed does not exist for a builder that clears. Rewrite criterion 2 as the result: "a consumer built into a destination that held a stale file does not contain that file: `createReplayConsumer` fails naming the destination and extracts nothing, `createAcceptanceConsumer` keeps clearing its fixed root".
- B2 `brief.md:17` (criterion 3). The proof says existing offline replay tests show the four couplings still work against a built consumer. Replay tests replay committed recordings. Only `satellite-replay-consumer.test.ts` references `offlineLedgerInitSpawn` against a consumer, and `seedTechPack` is shared through `fixtures/backlink-audit-spine/replay.ts`. I found no test that runs the composition-spine stage-6 staging in `capture-finalize.ts` without a model launch. Rewrite the proof: "the plan names, per coupling, the existing test that runs it against a built consumer; where none exists the leaf adds one offline case that stages the inputs and checks they resolve outside the excluded trees. No paid call".
- B3 `design.md:7-8`. Decisions 1 and 2 collide on one path. Decision 1 excludes `test-audit-backlink-portfolio/kit/fixtures/recordings/`. Decision 2 keeps skill `fixtures/` trees that production scripts read, and `test-audit-backlink-portfolio/scripts/verify-analysis-completion.ts:16` reads `kit/fixtures/recordings/pass-two-review-notes/run-artifacts`. Add one line: "the exclusion wins: that script runs only as `test:backlink-analysis-completion` from the framework root (`package.json:166`), and no skill text names it".
- B4 `brief.md:15` (criterion 1). `.claude/hooks/tests/harness/prereq.ts:13` reads `fixtures/csp-spine/recordings/stage-1/session.json`, so a kept file reads an excluded tree. It only throws `MISSING_PREREQ` in tests, so it is harmless, but the plan should record it as known and not as a kept-tree defect.

## bun-test-exit-cleanup

- E1 `design.md:17`. Two owned paths are wrong. At head the files are `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` and `.claude/skills/dev-build-astro/test/css-layer-imports.test.ts` (`git ls-files | grep`), not under `.claude/hooks/tests/`. Rewrite with those paths, plus `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts`.
- E2 `brief.md:14` (criterion 2). "Every `bun test` file under `.claude/` that creates a temp root still removes it" is a claim about several hundred files the leaf does not own, and no proof in the leaf shows it. Rewrite: "the five edited files hold no `process.on('exit')` or `beforeExit` cleanup, and each still passes".
- E3 `brief.md:14` proof. `framework:verify:cheap` runs none of the five files. The two hook tests run in `hooks:selftest` (core), `verify-form-delivery.test.ts` in `test:form-delivery` (core), and the two skill tests in `test:sb-arch-selftests` (`framework:verify:rest-c`). Rewrite the proof: "`bun run test:sb-composition-page-map`, `bun run test:sb-arch-layer-imports`, `bun run test:form-delivery` and `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/context-embed.test.ts` pass".
- E4 `design.md:19`. The base grep will hit `effort-evidence-reconcile.test.ts:566`, where the handler sits inside a child-script template run by plain `bun` and is correct. Add: "a handler inside a spawned child script is not an instance".

## bun-test-path-args

- P1 `brief.md:14` (criterion 2). The named classes (SKILL.md, kit, references, plan templates) hold one bare line at head, `dev-cf-pages-deploy/kit/quickref.md:83`, and the design excludes it. The other 11 matches are in classes the criterion does not name: 5 fixture READMEs under `fixtures/unit-outcome/` (3 of them inside `recording/` folders), 4 test-file header comments (`satellite-review-spine.test.ts:23`, `check-unit-outcome-proof.test.ts:22`, two under `arch-define-entity/test/`), and 2 `meta.json` `proof` fields under `fixtures/client-voice-spine/`. As written the criterion is either already met or cannot be met without the excluded file. Rewrite: "the 4 test header comments and the 2 `unit-outcome` READMEs outside `recording/` folders carry `./`. The 3 READMEs inside `recording/` folders and the 2 `meta.json` fields stay as recorded. `quickref.md:83` is `client-skill-verify`'s".
- P2 `brief.md:13` proof. `verify-aliases.test.ts` runs in `hooks:selftest`, a core member, not in cheap. Rewrite: "`bun test ./.claude/hooks/tests/verify-aliases.test.ts` passes".

## declared-argv-refusal

- A1 `brief.md:14` (criterion 2) proof. The replay suites are core members, not cheap: `test:recording-replay` and `test:cf-workers-deploy` sit in `framework:verify:core`. Rewrite: "`bun run test:recording-replay`, `bun run test:cf-workers-deploy` and `bun run test:cf-pages-deploy` pass".

## Cross-leaf

- C1 Three leaves delete lines from `learnings/LESSONS.md` (hook-tests-typecheck lines 79 and 83, blind-capture-consumer line 187, declared-argv-refusal line 222). `.gitattributes` sets `learnings/LESSONS.md merge=union`. A union merge keeps both sides of an overlapping hunk, so a deleted line can return when another branch edits nearby lines. Low confidence, not tested. Each brief's lesson criterion should say the removal is checked on main after merge, not only in the leaf diff.
