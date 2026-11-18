# Map D: test-proof-integrity

Slot D (claude-fable-5-2). Framework head `9ed11cb185`, Bun 1.4.4, main checkout, 2026-11-18. This host has 32 cores and 123 GB RAM (`nproc`, `free -g`), so it cannot show the #633 symptom itself. All probes ran in the session scratchpad and were deleted. No client repo was read and no paid call was made.

## 1. Seeds at head

| Seed | At head | Evidence |
|---|---|---|
| #633 verify fan-out | Reproduces by inspection. The symptom was not rerun (needs a 22 GB host). | `package.json:182` starts 17 lanes with `bun run --parallel`. `hooks:selftest` adds `--parallel=8` (`package.json:8`) and `test:render-satellite` adds `--parallel=4`. `bun run --help` on 1.4.4 lists `--parallel` and `--sequential` only, with no job cap. The pin is live: `.claude/hooks/tests/run-with-root-state-guard.test.ts` test "framework core runs the parallel lanes without chained wrappers" asserts `startsWith('bun run --parallel --no-exit-on-error ')`. The consumer trigger is live: `.claude/skills/write-satellite-content/SKILL.md:159`. |
| #665 tests outside typecheck | Reproduces. | `tsconfig.hooks.json` excludes `.claude/**/tests/**`. No script runs `tsconfig.tests.json` (grep of `package.json`). `tsc --noEmit -p tsconfig.tests.json --types bun`: exit 2, 511 errors in 138 files, 8.5 s. Seed case 2 is in that output: `gates.test.ts(13,8): error TS2459`. Seed case 1 (`satellite-config-fixture.ts:9`) is still typed as the consumer view. |
| #668 leaf path in script | Named site fixed at head. | `56d3da3276` (2026-10-11) moved the self-test to `mkdtempSync(os.tmpdir())`, now `verify-variant-parity.ts:309`. One sibling is live: `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:49` holds an absolute path into `issues/chart/client-voice-writing/fixtures/landing`. |
| #669 `bun test .claude/...` | Reproduces, but the seed overstates it. | Alone, the command fails loudly: `bun test .claude/hooks/tests/secret-field-registry.test.ts` prints "filters did not match any test files" and exits 1. It is silent only in a mixed command: `bun test .hidden/probe.test.ts vis/v.test.ts` ran 1 file of 2 and exited 0 (scratch probe). 12 live lines under `.claude` still print the bare form, for example `dev-cf-pages-deploy/kit/quickref.md:83`. No package script uses it (0 of 219). |
| #670 consumer ships tests | Reproduces. One seed detail is stale. | `createReplayConsumer` runs `git archive <rev>` with no pathspec (`satellite-replay-consumer.ts`, function `createReplayConsumer`). 40 files use it. The seed says only the pitch driver strips tests. At head 16 driver files carry their own strip list (`git grep -lE "TEST_RELS|\.test\.ts',"`), and about 24 users carry none. |
| #671 exit handlers | Reproduces. It recurred today. | Scratch probe: `exit` and `beforeExit` markers absent, `afterAll` marker present, with and without `--isolate`. Live cleanup-by-exit sites run under `bun test`: `validate-handoff-schema.test.ts:1838,3356`, `composition-page-map.test.ts:33`, `verify-form-delivery.test.ts:21`, and `css-layer-imports.test.ts:28`, which was added in `29a728e473` on 2026-11-18, 34 days after the lesson. `context-embed.test.ts:114` is a dead line beside a working `afterAll` on line 115. |
| #672 argv drift | Named case fixed. No drift at head. | Scratch compare of all three recording `cases.json` files against their `case.json`: 53 declared, 0 drift, 0 missing either way. The mechanism remains: `recording-replay.ts` uses `decl?.argv ?? found.json.argv`. A drift fails loudly as `recording-missing` in replay tests. |

## 2. Root mechanisms

- M1 Load decides the result (#633). Fan-out is fixed at lane count, limits are fixed wall-clock timeouts, and nothing connects either to the host's memory. Fails without a defect.
- M2 Test code is outside the compiler (#665). Bun erases types, so a wrong type import or fixture shape runs green. Passes without proof.
- M3 A copy of the repo is the capture consumer (#670). The child gets the test that judges it. Passes without proof.
- M4 Cleanup tied to an event the runner never emits (#671). A silent no-op that leaks scratch.
- M5 One fact stored twice (#672 declared argv vs recorded argv, #668 a path literal vs a derived path). Fails without a defect, loudly.
- M6 A path argument read as a filter (#669). Loud alone, silent only when mixed with a matching path.

The seeds do not share one mechanism. M1, M2 and M3 are independent. #668, #669 and #672 are already loud or fixed and do not need a mechanism change.

## 3. Systems view

Stocks at head: 219 package scripts, 175 of them `test:*`. 354 hook test files, 571 skill test files. 270 lesson lines, 209 history files. 511 uncompiled type errors in hook tests. 12 stale proof lines. 34 leaked framework scratch dirs among 320 entries in `/tmp` on this host.

- SL1 Speed pressure drives fan-out, and no flow pushes back (reinforcing). `verify-core-waves` (Closed 2026-10-26) and `merge-verify-time` (handed off 2026-10-28) both set wall-time targets "on this host". The measuring host has 123 GB. The using host has 22 GB. The only balancing signal, memory on a small host, never reaches the place where the lane count is chosen.
- SL2 The framework's own proof stock flows into every consumer run. `write-satellite-content/SKILL.md:159` makes a client content phase run the whole framework suite (5141 hook tests plus browsers, per #633). A red there becomes log residue, and the residue hook blocks the lane. Each test added to the framework raises the chance that client work stops for a reason unrelated to the client.
- SL3 Text pins freeze the workaround. The runner string is asserted literally, so the one local fix (`--sequential`) turns a test red. Lock 4a already names this.
- SL4 Lessons do not drain into behaviour. The exit-handler lesson is dated 2026-10-15 and the same idiom was merged again on 2026-11-18. Six of the seven seeds are lessons re-filed as "Checkable". Turning each into a check grows the check stock that SL1 and SL2 already overload.
- SL5 The uncompiled stock grows unseen. `skills-typecheck` (handed off 2026-11-14, landed as `package.json:193`) kept tests out. Nothing drains the 511 errors, so the cost of wiring rises each week it is deferred.
- SL6 Per-driver strip lists are a second stock of the same fact. 16 drivers each list the tests to delete. A new test is invisible to all of them.

What to remove so the classes cannot recur:

- C1 Remove `framework:verify` from consumer-run skill text (SL2). This cuts the path from framework test count to client stoppage.
- C2 Remove the runner-string pin (SL3, lock 2a). The staged-run behaviour tests in `verify-aliases.test.ts` (cheap red stops core, one red core lane still runs the others) already prove what matters.
- C3 Remove tests from the default capture consumer and delete the 16 strip lists (SL6).
- C4 Remove the dead `tsconfig.tests.json`, or run it. A config nobody runs reads as coverage.
- C5 Add no check for #668, #669 or #672. Each is already loud or fixed.

## 4. Material forks

K1 How to stop load from deciding verify (#633)
- O1 Cut `bun run framework:verify` from consumer-run Verification text and delete the runner pin. Could break: a skill author loses the reminder to run verify, which the merge check already runs.
- O2 Replace `bun run --parallel` with a pooled runner that takes a job count from the environment. Could invite: a second runner to maintain, and a default nobody measures.
- O3 Make core sequential. Breaks the `merge-verify-time` target (about 2450 s against 960 to 1240 s, per #633).
- Pick: O1. It removes the reason a 22 GB client host runs the suite at all. Add O2 only if Q1 finds a consumer flow that truly needs the full suite.

K2 Hook tests and the compiler (#665)
- O1 Fix the 511 errors and run the tests project in cheap with no baseline file.
- O2 Delete `tsconfig.tests.json` and accept untyped tests.
- O3 Wire it now with an error baseline. Invites a baseline stock that only shrinks by effort.
- Pick: O1. Both recorded cases are exactly what the compiler reports. Set `"types": ["bun"]` in the hooks config in the same leaf (see S1). Size risk: TS2339 alone is 232 errors, so the plan may need two waves.

K3 Capture consumer contents (#670)
- O1 `createReplayConsumer` archives without test trees and without `issues/` by default, and the per-driver lists are deleted. Could break: a driver that reads a fixture from inside the consumer instead of from the source root.
- O2 Keep per-driver lists and add the missing ones. Invites the same miss on every new test.
- Pick: O1. A released install already has no `issues/` (`admin-factory-update/scripts/release-build.ts:19`), so O1 also brings the consumer closer to a real install.

K4 Scratch cleanup under `bun test` (#671)
- O1 Change the four live sites to `afterAll` and delete the dead line. No guard.
- O2 O1 plus a grit rule in the existing lint lane that rejects `process.on('exit'` in `*.test.ts`.
- O3 O1 plus the verify wrapper owning one run-scoped `TMPDIR` and removing it at the end. Also covers killed tests, where `afterAll` does not run either. Could break: unix socket path length and tests that assert `/tmp` paths (low confidence, untested).
- Pick: O2. The recurrence on 2026-11-18 shows lesson text does not hold. The rule has an owner (lint in cheap), matches literal code, and names the recovery. O3 is the stronger removal but needs a probe first (Q4).

K5 Seeds needing no mechanism change (#668, #669, #672)
- O1 Close #668 and #672 with the evidence in section 1. Fix the 12 stale `bun test .claude/` lines and `capture-shared.ts:49` as direct edits. No new check.
- O2 Add a slug scan, a doc lint and a drift check. Three form checks, against locks 2a and 3a. A slug scan would also hit ordinary words, since 853 leaf slugs include names like `redirect-region`.
- Pick: O1.

## 5. Pitfalls

- P1 O1 of K1 leaves framework developers on small machines with the same flake. Removal: delete the pin, so a local `--sequential` is a one-word edit that fails nothing.
- P2 Fixing 511 type errors by casting (`as unknown as`) hides them again. LESSONS.md:55 records that exact failure. Removal: the leaf's review rejects new casts in the diff.
- P3 Stripping tests from the consumer may change what a recorded child sees and make old recordings look stale. Removal: confirm replay tests judge outputs, not consumer file lists, before the leaf starts (Q3).
- P4 `bunfig.toml` preloads `./.claude/hooks/tests/harness/spec-sandbox-preload.ts` for `bun test`. A consumer without `hooks/tests` cannot run `bun test`. Removal: keep `harness/` in the consumer, or confirm no capture child runs `bun test`.
- P5 A grit rule that matches the string also hits `effort-evidence-reconcile.test.ts:566`, where the handler sits inside a child-script template and is correct. Removal: the rule matches call expressions, not text.
- P6 Two leaves edit `package.json` verify lines. Removal: land them in sequence, with no shared logic.

## 6. Proposed split

- L1 `verify-load` (M1, #633). Outcome: no consumer-run skill text tells a session to run `framework:verify`, and changing the core runner flag turns no test red. No dependency.
- L2 `tests-typecheck` (M2, #665). Outcome: `bun run framework:verify:cheap` fails on a hook test that imports a type its module does not export, and `hooks:typecheck` passes in a checkout with a stray `node_modules/@types` entry. No dependency. Touches the same `package.json` line as L1.
- L3 `consumer-without-judge` (M3, #670). Outcome: a consumer built from a fixture repo holding a test file and an `issues/` file contains neither, and no driver carries its own strip list. No dependency.
- L4 `test-scratch-cleanup` (M4, #671). Outcome: a `bun test` run of the four files leaves no new directory in the temp root, and lint fails on a test file that registers exit cleanup. No dependency.
- Direct, no leaf: close #668 and #672 with evidence, and fix the 12 proof lines and `capture-shared.ts:49` (#669, #668 sibling).

Open leaves touching these files: none of the 11 in `issues/open` (`akrogon status`, 2026-11-18) is about verify, typecheck or replay.

## 7. Questions and surprises

- Q1 Does any consumer flow need the full framework suite, or only the consumer's own gates? `write-satellite-content` Verification reads like framework-development text that reached client runtime. This decides K1.
- Q2 How many of the 511 errors come from `strict: false` interacting with files that pass under the strict hooks config? Ten non-test files, such as `.claude/hooks/index.ts`, show errors only under the tests config. Low confidence on cause.
- Q3 Do any replay tests bind to consumer file lists or byte counts that stripping would change?
- Q4 Does a run-scoped `TMPDIR` break browser or socket tests?
- Q5 Are the 20 tracked `.ts` files with a literal `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b` path (for example `workflow/scripts/lib/blueprint-run.ts:22`, `context-acceptance-consumer.ts:37`) deliberate? Recorded sessions bind that cwd (`schema-spine.test.ts:163`). If deliberate, capture drivers run on one machine only, and that should be stated once.

Surprises:

- S1 `bun run hooks:typecheck` exits 2 in the main checkout today (`TS2688: Cannot find type definition file for '@types'`). Cause: `node_modules/@types/@types` is a symlink to its own folder, dated Oct 28, untracked. With `--types bun` it exits 0. So `framework:verify:cheap` is red here for a local reason, and `skills-typecheck` recorded it as friction only. An explicit `types` entry removes the class.
- S2 #669 is not a silent pass when run alone. The silent case is the mixed command.
- S3 The capture consumer includes `issues/` and `learnings/` (21,802 tracked files), which hold plans, expected outputs and review findings. A released install has no `issues/`. No evidence yet that a child read them. Low confidence on harm, same mechanism as #670.
- S4 The exit-handler idiom was merged again on the day of this map.
