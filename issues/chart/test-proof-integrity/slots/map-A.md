# Map A: test-proof-integrity

Head `9ed11cb185` (main, 2026-11-18), Bun 1.4.4, host 123 GB / 32 cores.

## 1. Reproduction at head (lock 6a)

| Seed | At head | Evidence |
|---|---|---|
| #633 verify fan-out | Reproduces by inspection | `package.json` `framework:verify:core` = `bun run --parallel --no-exit-on-error` over 17 lanes. `.claude/hooks/tests/run-with-root-state-guard.test.ts:62-64` pins the literal prefix (and `:86-88` pins the same for cheap). `bun run --help` offers only `--parallel` and `--sequential`, no job limit. Not reproduced as memory failure here (123 GB). |
| #633 downstream | Reproduces | `.claude/skills/write-satellite-content/SKILL.md` `## Verification` tells a client run to run `skills:scan`, `hooks:typecheck` and `framework:verify` (last touched 52274b69a1, 2026-11-17). Those judge framework source, not the skill's outputs. `meta-create-skill` and `test-audit-technical-seo` ask the same but only "from the framework repository". |
| #665 hook tests untyped | Reproduces, worse than reported | `tsconfig.hooks.json` excludes `.claude/**/tests/**`; `tsconfig.skills.json` excludes `*.test.ts`, `test/`, `tests/`, `fixtures/`. `tsconfig.tests.json` (untouched since 2026-04-20) does not even start: `tsc -p tsconfig.tests.json` → `TS2688 Cannot find type definition file for '@types'`. With `types:["bun"]` added in a scratch copy: 511 errors in 138 files at its own `strict:false`; 695 errors in 128 files at strict. Both named cases show (`gates.test.ts(13,8) TS2459`). Skill tests (379 `*.test.ts`) are outside every typecheck too. |
| #668 hardcoded paths | Reproduces | 10 literal `.temp/<leaf-slug>/` scratch roots matching leaf slugs (apply-change-routes, audit-phase-inputs, backlink-run-identity, context-acceptance, gate-input-sources, output-dir-identity, phase-capture, pilot-trials, technical-page-inventory, unit-path-authority) across hook tests and capture scripts. Worse: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:49` hardcodes `/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/landing` (absolute path into a chart folder on one machine). |
| #669 `bun test .claude/...` | Already loud at head | `bun test .claude/hooks/tests/secret-field-registry.test.ts` runs no test but exits 1 with the exact fix in its note. A published command of this form fails, it cannot pass. Six fixture READMEs still print the wrong form (`.claude/hooks/tests/fixtures/unit-outcome/*/README.md`). Propose close as delivered by Bun's exit-1 refusal; README lines are a doc fix inside a touching leaf. |
| #670 replay consumer ships tests | Reproduces | `satellite-replay-consumer.ts` `createReplayConsumer` does `git archive <rev>` + extract, strips nothing; 49 files use it. History `2026-10-08-capture-child-reads-replay-test.md`: a capture child read `client-voice-spine.test.ts` and wrote to its assertions. Note: `test/` dirs are not all removable: the helper itself preloads `.claude/skills/arch-plan-satellite-network/test/init-preload.ts` in the consumer. |
| #671 exit handlers | Reproduces | Scratch probe: `process.on('exit')` and `beforeExit` in a `bun test` file never fire (marker files not written, one- and two-file runs). Live sites: `validate-handoff-schema.test.ts:1838,3356`, `context-embed.test.ts:114`, `composition-page-map.test.ts:33`, `verify-form-delivery.test.ts:21`, and new since the seed: `dev-build-astro/test/css-layer-imports.test.ts:28` (added by head commit 45bcc525fa line). `effort-evidence-reconcile.test.ts:566` writes one inside a spawned child script (not under bun test, fine). `spec-sandbox-preload.ts` already uses `afterAll` with the exit handler only as the non-test fallback. |
| #672 argv drift | Mechanism reproduces, no live drift | `recording-replay.ts` `replayRecording` uses `decl?.argv ?? found.json.argv`. Scratch scan of all 4 `cases.json` (53 declared argv): 0 drift today. Nothing compares the two copies. |

## 2. Root mechanisms

- M1 Proof placement and size: the whole framework suite is the unit every caller runs, at fixed full fan-out, with the fan-out pinned by a literal test. #633 and its client blocker. A client phase running framework self-tests is a proof in the wrong place.
- M2 Proof that runs but checks less than it claims: tests outside every typecheck (#665), a capture child reading the test that judges it (#670), two copies of a recording's argv (#672). Each is a proof whose input or check is not the one it names.
- M3 Test hygiene with silent leaks: exit-handler cleanup that never runs (#671), fixed scratch paths named after a leaf or a machine (#668). Harm is leaked scratch, cross-run collisions and a capture that only runs on one machine; neither makes a proof pass falsely.
- #669 is no longer a mechanism at head (Bun refuses loudly).

## 3. Systems view (operator message 4)

- Stocks: 354 hook + 379 skill test files, none typechecked; 695 strict type errors already in the hook test stock; 17 core lanes; 49 replay-consumer callers; 53 hand-declared argv patterns.
- Reinforcing loop R1, verify growth: each fix adds tests to a lane, core grows, consumers and merges run it whole, memory and time grow, timeouts become flakes, flakes produce seeds, seeds add tests. Verify-core-waves (closed 2026-10-26) measured `rest-d` at 73% of core, so concurrency is not where the time is; it is where the memory is.
- R2, untyped stock: tests outside typecheck accrue type errors; the larger the backlog the costlier the switch-on, so it is deferred (tsconfig.tests.json broken since April).
- R3, lessons to seeds: six of seven seeds here are lesson-mined "no check notices" asks. Each asks for a scanner. Lock 3a says fix the instance and add no notices check; removing the mechanism at its single source is still allowed and retires the lesson.
- Balancing loop that under-corrects: the `--parallel` pin (`:62-64`) blocks the only local relief for #633, so the consumer workaround is editing a framework test.
- Leverage: remove, don't add. (a) Delete the literal `--parallel` pins (lock 4a). (b) Remove framework self-tests from client skill verification (lock 2a; what still catches it: the framework's own merge verify on every framework commit). (c) Fix #670 and #672 inside their single shared helper so all callers inherit it (no scanner). (d) Put tests into the existing typecheck rather than a new check.

## 4. Material forks

F1 #633 relief. Options: 1a remove `framework:verify` (and `skills:scan`, `hooks:typecheck`) from `write-satellite-content` Verification and delete the literal runner pins so concurrency is a free implementation choice; then bound core concurrency by a lane limit read from available memory or an env var. 1b only an env var override, default unchanged. 1c sequential core everywhere (doubles core time; rejected by verify-core-waves data). Pick: remove the client run (unblocks content-finalize now, no measurement needed) plus delete the pins; whether to add a lane limit needs a measured peak per lane (none recorded) — a model-knowledge guess at a limit would be invented, so default is: delete pins, add an opt-in `--sequential` path for consumers only if a fork round decides it. Breaks later: a consumer running verify still OOMs on 22 GB. Invites: a memory-aware limiter (machinery) — only with a measured basis.

F2 #665 scope. 2a add hook tests and skill tests to a typecheck run by `checks: cheap`, fixing the 511/695 existing errors in the same leaf (large diff, mechanical). 2b switch on with a baseline: typecheck tests but only new or changed files fail. 2c only fix tsconfig.tests.json and the two named cases. Pick 2a at the loose `tsconfig.tests.json` strictness first? Low confidence on the size; the errors may be cheap (many in one fixture builder). Question for consultants: strict or loose, one leaf or split hooks/skills.

F3 #670 shape. 3a `createReplayConsumer` removes test files and test fixtures that judge recordings from every consumer it builds (keeping preloads the consumer itself runs) — a removal at one source. 3b opt-in `stripTests` flag per caller (multi-mode, lock-contrary). 3c leave to each driver (status quo). Pick 3a; open for the plan: the exact path set that no consumer run reads.

F4 #672 shape. 4a `replayRecording` refuses at load when any declared pattern does not match its own recording's argv (loud at point of use, same `patternMatches`). 4b delete declared argv and keep slot markers in each recorded `case.json`. 4c a separate scanner (refused by 3a). Pick 4a, smallest; 4b is cleaner long-term but rewrites 53 recordings.

F5 #671 and #668. 5a fix the 6 exit-handler sites and the 11 fixed scratch paths to the existing harness (`afterAll`, mkdtemp helpers under `.claude/hooks/tests/harness/`), no new check (lock 3a). 5b add a biome grit rule banning `process.on('exit'|'beforeExit')` in `*.test.ts` and absolute `/home/` paths. Pick 5a; 5b only if consultants show the flow is high (a new site appeared in head commit 45bcc525fa, so inflow is real — counter-evidence for 5a).

F6 #669 close. Close as delivered by Bun 1.4.4 exit 1; fix the 6 README commands in the leaf of F5.

## 5. Pitfalls

- Deleting the `--parallel` pin without a behavior test of what the runner must preserve (exit code on child failure) — `:552` already tests that behavior; keep it.
- Typecheck switch-on landing red on main for unrelated test edits merged in parallel: the leaf must fix all errors at its base and the check must be in `cheap` so every later leaf sees it.
- Stripping tests from consumers that a replay driver itself runs (preloads under `test/`): plan must list consumer-run paths from the 49 callers.
- Removing client-run framework verify might hide a real content-finalize failure: name what still catches it (the skill-local contract test and the gates step remain).

## 6. Proposed split (one issue or epic, framework)

- L1 verify-placement (#633): client skill verification runs only checks that judge its outputs; literal runner pins deleted.
- L2 test-typecheck (#665): hook and skill tests typechecked in `cheap`.
- L3 capture-consumer-tests (#670): replay consumers carry no test that judges a recording.
- L4 declared-argv (#672): replay refuses a declaration that does not match its recording.
- L5 test-scratch-hygiene (#668, #671, #669 READMEs): scratch removed by afterAll/mkdtemp, no machine or leaf paths.
No dependency between them; L2 touches many test files and will conflict textually with L5 (file overlap is not a dependency).

## 7. Practitioner questions

- What peak memory does each core lane take (needed before any limiter)?
- Strict or loose for tests? `tsconfig.tests.json` chose loose in April; why?
- Do real consumer installs need tests at all (release ships them; #633's reporter ran verify in a consumer)?
