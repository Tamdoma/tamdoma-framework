# Final-shape check: test-proof-integrity — Slot C

Checked against `/home/ivan/Work/infra/tamdoma/framework/issues/chart/test-proof-integrity/slots/final-shape.md` at `main` head `08e322db25`.

## F1 verify-relief (`#633`)
Two traps in `F1.2` (`run-verify-stages.ts` running each stage's member scripts itself) that no line currently removes:
1. **Silent zero-coverage trap in `package.json` graph walkers**: `.claude/workflow/scripts/contracts-verify.ts:875` (`reachableScriptNames`), `.claude/hooks/tests/verify-aliases.test.ts:56-64,80-91` (`isCompositionAlias`, `directTokens`), and `.claude/hooks/tests/scratch-root-inventory.test.ts:39-51,398` (`expandScripts(pkg.scripts, ['framework:verify:core'])`) all discover stage members by parsing `bun run ... <members>` strings in `package.json`. If `framework:verify:cheap` or `framework:verify:core` in `package.json` is rewritten away from `bun run ... <members>`, `expandScripts` and `reachableScriptNames` stop descending into the 17 core members — turning `scratch-root-inventory.test.ts:398` into an empty-set false pass and breaking `contracts:verify`. *Removal*: Keep `framework:verify:cheap` and `framework:verify:core` as `bun run ... <members>` in `package.json` (also preserving standalone `bun run framework:verify:core`), and have `run-verify-stages.ts` read `package.json` to expand a `bun run <stage>` stage's member list under `TAMDOMA_VERIFY_JOBS`.
2. **Multi-child signal leak in `run-verify-stages.ts:71-85,97-99`**: `run-verify-stages.ts` currently holds one `let currentChild: ChildProcess | null = null` (`:71`) and signals only `currentChild` on `SIGTERM`/`SIGINT` (`:76,80`). Running `>1` stage members concurrently without tracking the active `Set<ChildProcess>` (and signaling every active child/process group on `SIGTERM`/`SIGINT`) leaves `N - 1` parallel member trees orphaned on interrupt.

## F2 test-typecheck (`#665`)
**Factual error / trap in `"at the existing strict options"` (Line 12)**:
`tsconfig.hooks.json:6-9` sets `"lib": ["ES2023"], "module": "es2022", "moduleResolution": "node"` (strictness itself comes from `tsconfig.base.json:4` `"strict": true`). Running `./node_modules/.bin/tsc --noEmit -p tsconfig.tests.json --strict --types bun,node` at `08e322db25` emits **`33` non-type-bug compiler-option errors**, including **`22` errors outside `.claude/hooks/` in clean production `.claude/skills/` files** imported by hook tests:
- `19` missing-DOM errors (`TS2304`/`TS2584` `window`, `document`, `HTMLInputElement`, etc.) in `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts:252-473`, `2` (`XMLHttpRequest`) in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:827`, and `2` (`RequestInfo`) in `.claude/hooks/tests/ia-spine.test.ts:175,838` because `"lib"` omits `"DOM"`.
- `2` `TS5097` `.ts`-extension import errors in `.claude/skills/write-review-copy/scripts/check-review-edit.ts:21` and `.claude/hooks/tests/fixtures/gate-route-binding/scripts/prove-live-build.ts:73` because `moduleResolution` is `"node"` rather than `"bundler"` + `"allowImportingTsExtensions": true` (`tsconfig.skills.json:5-10`).
- `6` `TS1375` top-level `await` errors in `.claude/hooks/tests/fixtures/backlink-audit-spine/scripts/no-network.ts:13-28` (moduleless preload script).

Because Line 12 also forbids casts and `@ts-ignore`, reading `"at the existing strict options"` as forbidding `lib` / `moduleResolution` alignment traps the leaf on 22 production skill errors. Phrase Line 12 as keeping `tsconfig.base.json`'s full `strict: true` while permitting Bun-matching `lib` (`DOM`, `DOM.Iterable`) and `bundler` / `allowImportingTsExtensions` in `tsconfig.hooks.json` alongside `types: ["bun", "node"]` (note: `tsconfig.hooks.json:15` also includes `.claude/workflow/**/*.ts`, which stays green).

## F3 blind-consumer (`#670`, `#668` instance)
**Conflict / regression trap between Line 18 (shared exclusion list) and Line 21 ("The per-driver strip lists are deleted")**:
1. Two per-driver lists — `TRIAL_MACHINERY` in `.claude/workflow/scripts/run-satellite-live-replay.ts:1967-1975` and `CAPTURE_MACHINERY` in `.claude/workflow/scripts/run-satellite-cadence-capture.ts:125-137` (imported and asserted by `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts:15,112-116`) — strip **non-`*.test.*` workflow judge/trial scripts and fixtures** outside `.claude/hooks/tests/` and `kit/fixtures/recordings/`: `.claude/workflow/scripts/lib/satellite-trial*.ts`, `.claude/workflow/scripts/trial-segment-guard.ts`, `.claude/workflow/scripts/check-satellite-live-replay.ts`, `.claude/workflow/scripts/run-satellite-{live-replay,update-replay,cadence-capture}.ts`, and `.claude/workflow/scripts/fixtures/{pilot-trials,satellite-update-replay}`. Deleting those lists (Line 21) without absorbing them into Line 18 (or retaining non-test trial-machinery strips in those two drivers and updating `run-satellite-cadence-capture.test.ts:112`) regresses existing isolation and breaks `run-satellite-cadence-capture.test.ts`.
2. Three additional committed recording/oracle trees outside `.claude/hooks/tests/` are missed if Line 18 only names the two `kit/fixtures/recordings/` paths:
   - `.claude/workflow/scripts/fixtures/` (`execute-branch`, `gate-run-receipts`, `log-facts-proof`, `pilot-trials`, `satellite-live-replay`, `satellite-update-replay`)
   - `.claude/workflow/scripts/recordings/` (`variant-count-proofs`)
   - `.claude/workspaces/seo/satellite-network/test/fixture-network/` (contains complete `00-network`..`04-content` and `homepage-chain/recordings` answers for `fixture-network-2026-q1`, which `seedFixtureNetwork` at `satellite-replay-consumer.ts:310,329-339` seeds from `FRAMEWORK_ROOT` while deliberately withholding `pools/` and `citations.json` from the consumer).

## F4 exit-cleanup (`#671`)
No objection.

## F5 test-path-args (`#669`)
No objection.

## F6 declared-argv (`#672`)
No objection.

## Split
Two unnoted textual overlaps on Line 39:
- `.claude/hooks/tests/context-embed.test.ts` is touched by both `bun-test-exit-cleanup` (`:114` dead `process.on('exit')`) and `hook-tests-typecheck` (`:95` `TS2739` at `08e322db25`).
- `.claude/skills/dev-cf-pages-deploy/kit/quickref.md:83-87` is touched by both `verify-lane-limit` (`F1.1` removing `hooks:typecheck` / `hooks:verify` / `framework:verify`) and `bun-test-path-args` (`F5` fixing `bun test .claude/skills/dev-cf-pages-deploy/test` on `:83`).
Otherwise no objection.
