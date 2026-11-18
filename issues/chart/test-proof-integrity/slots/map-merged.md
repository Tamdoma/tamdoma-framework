# Merged map: test-proof-integrity

Sources: map-A.md, map-B.md, map-C.md, map-D.md, map-E.md (all blind, head `9ed11cb185`, Bun 1.4.4). Tags name the slots that wrote the line. The maps carry each seat's per-fork pick, rejected options, evidence and pitfalls, so they serve as the blind fork notes for the forks below.

## Reproduction at head

- #633 reproduces by inspection: 17 core lanes under `bun run --parallel`, no job cap in Bun 1.4.4 (A,B,C,D,E). Literal runner pins at `run-with-root-state-guard.test.ts:62-64,86-88` (A,B,C,D,E); C also names script-name pins in `verify-aliases.test.ts:853-895` (C). Client trigger: `write-satellite-content/SKILL.md` `## Verification` runs `skills:scan`, `hooks:typecheck`, `framework:verify` in client runs (A,C,D; E as Q4). C adds three more consumer-facing docs: `test-audit-technical-seo/SKILL.md:455`, `design-bootstrap-image-slots/kit/quickref.md:48-51`, `dev-cf-pages-deploy/kit/quickref.md:83-87` (C). Memory failure not reproduced on this 123 GB host (A,B,C,D,E).
- #665 reproduces: tests excluded from every typecheck; `tsconfig.tests.json` unrun; with `--types bun` it gives 511 errors at its own `strict:false` (A,B,C,D,E), of which ~232 TS2339 are false errors in production code caused by `strict:false` (C,E). Strict run over hook tests: 506 errors in ~115 test files (C); 695 in 128 files with hooks options (A). Both named cases show (A,B,C,D,E). `tsconfig.hooks-tests-fixtures.json` already strict-checks 5 harness files in cheap (B,C,E). Local `node_modules/@types/@types` self-symlink makes `hooks:typecheck` exit 2 here (TS2688) because `tsconfig.hooks.json` pins no `types` (C,D,E).
- #668 named site fixed by `56d3da3276` (B,C,D,E). Checkout guard and `scratch-root-inventory.test.ts:390` already block in-checkout scratch on verify paths (B,C). Leftovers: `.temp/<name>` dirs in non-verify scripts (A,C), `capture-shared.ts:49` absolute path into a chart fixture (A,D), `/home/ivan/.../.temp/proof-34b` in 4+ scripts, deliberate because Claude trust is keyed to that path (C,D). A slug scanner false-positives on domain names (C,D,E).
- #669: alone, `bun test .claude/...` exits 1 with the fix in its note (A,B,C,D,E). Silent only in a mixed command: `bun test .hidden/a.test.ts vis/v.test.ts` ran 1 of 2 and exited 0 (D). 12 stale lines under `.claude/` (C,D), 7 in an open leaf plan `issues/open/built-link-orphans/.../plan.md` (B,C). 0 in `package.json` (C,D).
- #670 reproduces: `createReplayConsumer` archives the whole revision (A,B,C,D,E). 15-16 drivers carry their own strip lists, ~18-24 carry none (C,D,E). `createAcceptanceConsumer` excludes only `issues` (C,E). Committed recordings already show children reading judges or prior outputs: backlink-audit-spine `analysis-second`, `analysis-v1-prior`; client-voice-spine `ecommerce/omit-fact/01-prep` read another suite's fixture; composition-spine `stage-2` (C). Archive includes a recorded answer under `issues/chart/shared-contracts/recordings/...` (B). Couplings: `init-preload.ts` under a skill `test/` dir preloaded inside the consumer (A,C), backlink `capture-audit.ts:198` runs a fixture builder inside the consumer (B), composition-spine stage-6 handoff passes `.claude/hooks/tests/fixtures/...` paths inside the consumer (C).
- #671 reproduces: exit and beforeExit never fire under `bun test` (A,B,C,D). Leaking sites with no teardown: `composition-page-map.test.ts:33`, `css-layer-imports.test.ts:28` (added 2026-11-18), `verify-form-delivery.test.ts:21` (B,C,D); B observed 20 leaked roots from one green run (B). Dead duplicates beside working `afterAll`: `validate-handoff-schema.test.ts:1838,3356`, `context-embed.test.ts:114` (B,C,D). `fixture-install/index.mjs:66` `createFixtureRoot` uses `process.on('exit')` and its self-test spawns plain `bun`, not `bun test` (C).
- #672: 53 declared argv, 0 drift (A,B,C,D,E). B's offline probe: a phantom `{prefix}` added to a declaration lets a never-recorded call replay as success (false pass), and the true recorded argv then fails `recording-missing` (B).

## Forks

### F1 Verify relief (#633)
- Remove framework-development verification commands from consumer-run skill text (A,C,D). Cost: none found; merge verify still runs on every framework change (A,D).
- Delete literal runner pins, keep behavior tests (`:552` exit-code, `verify-aliases` failure propagation) (A,B,C,D,E).
- Runner options: no runner change, local `--sequential` becomes a free edit (A,D); native sequential baseline, bounded groups only from the same member list if measured time is unacceptable (B); bounded pool with env override and conservative default (E); pool with automatic cap `floor(MemAvailable/3.5 GiB)` plus `TAMDOMA_VERIFY_JOBS` (C). Cost of pool: new owned runner, unmeasured per-lane memory (A,B,D,E); `rest-d` is 73% of core time, so concurrency is not where time is (A,E).
- Pitfalls: a verify-output parser keyed on Bun prefixes (E, not found); orphaned child trees on interrupt with a custom pool (C).

### F2 Test typecheck (#665)
- All hook tests into strict `hooks:typecheck`, fix ~506 errors, delete `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json` and `hooks:typecheck:state-fixtures` (C); fix errors and run the tests project with no baseline (D); discovered hook-test program with strict options, retire the 5-file special case once covered, no baseline (B).
- Harness only: extend the strict 5-file config to `tests/harness/*.ts`, fix the `gates.test.ts` import as an instance, delete `tsconfig.tests.json`; test bodies stay unchecked, accepted because Bun runs them (E).
- Rejected by all: wiring `tsconfig.tests.json` as is (strict:false false errors) (C,D,E); an error baseline (B,D).
- Pin `types` in the hooks config to remove the local TS2688 class (C,D,E).
- Skill tests (379-585 files) stay out of this chart (C,E; A raised).
- Pitfalls: casts hiding errors (`LESSONS.md:55`) (D); rebase surface with hook-test leaves in flight (C,E).

### F3 Blind capture consumer (#670)
- Strip once in the builder and delete per-driver lists (A,B,C,D,E).
- Scope: `issues/` + `.claude/hooks/tests/` (E); test trees + `issues/` (D); `issues`, `learnings`, all `*.test.*`, `test/`, `tests/`, `fixtures/`, in both builders, with `init-preload.ts` resolved from the framework root and composition-spine inputs staged (C); explicit input-only tree with preparation parent-side (B).
- Do not recapture contaminated recordings in this chart (no paid calls) (C).
- Pitfalls: a child that runs `bun test` needs `bunfig.toml`'s preload under `hooks/tests/harness` (D); legitimate in-consumer runs under skill `test/` (A,B,C,E).

### F4 Exit cleanup (#671)
- Fix the live sites to `afterAll` and delete dead duplicates (A,B,C,D,E); fix `createFixtureRoot` for `bun test` callers (C).
- Add a scoped Biome grit rule in existing `lint` (C,D,E); no rule (B; A unless inflow shown). Inflow shown: `css-layer-imports.test.ts:28` copied 2026-11-18 (A,C,D,E).
- Pitfalls: `afterAll` timeouts on heavy `rmSync` (C); setup throw before `afterAll` registration at `validate-handoff-schema.test.ts:3355` (C).

### F5 Declared argv (#672)
- Replay loader refuses a declaration that does not match its own recording, same `patternMatches` (A,C,E; B as minimal alternative).
- Persist the pattern at capture beside the concrete argv and replay from the recorded contract (B).
- Close, no change (D).

### F6 Closures
- Close #668 with `56d3da3276` (B,C,D,E; A reported leftovers).
- #669: no scanner (A,B,C,D,E); fix the 12 stale `.claude/` lines inside a touching leaf (A,C,E) or directly (D,E).

## Split

- One leaf per mechanism: verify relief, test typecheck, blind consumer, exit cleanup, declared argv (A,B,C,D,E with D folding #672 into a close). No real dependency (A,B,C,D,E). Textual overlap: `package.json` and `run-with-root-state-guard.test.ts` (F1, F2), `validate-handoff-schema.test.ts` and `context-embed.test.ts` (F2, F4) (B,C,D,E).

## Where slots differ

1. F1 runner: no change (A,D) vs sequential baseline (B) vs bounded pool (C,E).
2. F2 scope: all hook tests strict (B,C,D) vs harness only (E).
3. F3 scope: narrow evidence-based paths (D,E) vs all test/fixture trees plus learnings (C) vs input-only tree (B).
4. F4 lint rule: yes (C,D,E) vs no (B).
5. F5: loader refusal (A,C,E) vs format change (B) vs close (D).
