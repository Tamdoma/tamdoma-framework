# Intake: test-proof-integrity

## Scope

Proof machinery that can pass without proving anything or cannot run on a normal machine: verify memory fan-out, untyped tests, zero-test commands, unrun exit hooks, replay tests shipped into consumers, argv drift, hardcoded leaf paths.

Grouped by A (door t1xr) by root mechanism from the 44 seeds pulled 2026-11-17, after the session's systems pass (issues/chart/state-field-bugs/slots/systems-*.md). Destination: registered repo framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#633 (mirrored seed issues/seeds/633-framework-verify-fails-every-run-on-a-22.md)
- GitHub: Tamdoma/tamdoma-framework#665 (mirrored seed issues/seeds/665-hook-tests-are-outside-every-typecheck.md)
- GitHub: Tamdoma/tamdoma-framework#668 (mirrored seed issues/seeds/668-permanent-scripts-under-claude-can.md)
- GitHub: Tamdoma/tamdoma-framework#669 (mirrored seed issues/seeds/669-proof-commands-written-as-bun-test.md)
- GitHub: Tamdoma/tamdoma-framework#670 (mirrored seed issues/seeds/670-createreplayconsumer-ships-replay-tests.md)
- GitHub: Tamdoma/tamdoma-framework#671 (mirrored seed issues/seeds/671-test-files-register-process-on-exit.md)
- GitHub: Tamdoma/tamdoma-framework#672 (mirrored seed issues/seeds/672-cases-json-declared-argv-patterns-can.md)
- Operator: door session 2026-11-17, four messages in terminal t1xr

## Source: Tamdoma/tamdoma-framework#633

# framework:verify fails every run on a 22 GB consumer machine: framework:verify:core runs 17 heavy test scripts with bun run --parallel, and memory pressure turns into timeouts, browser crashes and killed children; the failing set changes each run

Source: Tamdoma/tamdoma-framework#633
URL: https://github.com/Tamdoma/tamdoma-framework/issues/633

Origin repo: Tamdoma/tamdoma-framework (installed consumer of release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5)

Unverified intake.

## Observation

In a consumer repo on release 07fdc535a8, `bun run framework:verify` (with `TMPDIR` on disk) failed in the core stage on four runs in a row on 2026-11-13/14: 90, 61, 42 and 57 failing tests. The cheap stage passed each time.

- Failure kinds: bun 5000ms test timeouts, beforeEach/afterEach hook timeouts, Playwright `async newContext: Target page, context or browser has been closed` in `test:cf-workers-deploy` (21-25 tests in two runs, none in the other), and killed child processes (`CHAIN_TEST_FAILED ... exit null`, `LEDGER_LOCK_TIMEOUT`) in `test:satellite-network`.
- The failing set changed every run.
- Running the same 17 core scripts one after another passed all of them (hooks:selftest 5141 pass, test:cf-workers-deploy 609 pass, rest-a to rest-d, test:satellite-network and the rest). Individual tests that failed in parallel runs also passed alone on repeat.
- Machine: 22 GB RAM, 22 cores, a browser and a few agent sessions open. Load average was below 3 at start. Memory was the constraint: 4-10 GB available and 10-18 GB of zram swap in use.
- Core stage time: 960-1240s in parallel against about 2450s summed when sequential.

## Location

- `package.json` script `framework:verify:core`: `bun run --parallel --no-exit-on-error` over 17 lanes.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts:62-64` ("framework core runs the parallel lanes without chained wrappers") requires the script to start with `bun run --parallel --no-exit-on-error `.
- Downstream: satellite-network-v2 content-finalize. write-satellite-content runs `framework:verify`, records the failure as log residue, and the LOG_RESIDUE hook then blocks the skill lane, so the blueprint cannot leave content-finalize.

## Reproduction

1. In a consumer repo on a 22 GB machine with a browser open, run `TMPDIR=$HOME/.cache/verify-tmp bun run framework:verify`.
2. The core stage fails with dozens of timeouts. Failed on 4 of 4 runs.
3. Run each `framework:verify:core` member with `bun run <script>` one after another. All pass.

## Expected behavior

framework:verify passes on a machine where every member passes, or the fan-out fits the available memory. A consumer can lower the fan-out without a framework test failing.

## Urgency

High for consumers on mid-size machines: framework:verify can never pass there, and that blocks satellite-network-v2 at content-finalize. Workaround: change `framework:verify:core` locally to `--sequential` and relax the line-64 assertion. That doubles the core stage time.

## Suspected cause

The core stage starts all 17 heavy lanes at once, several of them spawning browsers, dev servers and nested bun processes. That needs more memory than a 22 GB machine has free under normal use. Swapping then stretches tests past their fixed 5s/15s/30s limits and gets the Playwright browser and child processes killed. A contributing condition is that the parallel runner is pinned by a test, so the concurrency cannot be lowered locally.

View: both reporter and agent.

Files read: `package.json` (framework:verify, framework:verify:cheap, framework:verify:core, rest-a to rest-d), `.claude/hooks/scripts/run-verify-stages.ts`, `.claude/hooks/tests/run-with-root-state-guard.test.ts:55-70`, `.claude/hooks/tests/verify-aliases.test.ts:759-776`, and `.claude/skills/write-satellite-content/SKILL.md` (Verification). These are installed consumer copies, not the destination source.

Not inspected: peak memory per lane (not measured). Would disprove: a parallel core-stage pass on the same machine at similar free memory.

Related reports: Tamdoma/tamdoma-framework#470 and #495 (closed; cf-workers-deploy timeouts and capture-settle failures in full merge verify, possibly the same load symptom), #208 (closed; parallel lanes racing on in-repo files, a different mechanism) and #209 (closed; red run duration). Searched Tamdoma/tamdoma-framework, state all, for "framework:verify:core parallel" (limit 10), "verify parallel memory" (limit 10) and own reports since 2026-11-12 (limit 30).

## Source: Tamdoma/tamdoma-framework#665

# Hook tests are outside every typecheck script, so type errors in tests and fixtures pass

Source: Tamdoma/tamdoma-framework#665
URL: https://github.com/Tamdoma/tamdoma-framework/issues/665

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-13-fixture-helper-consumer-view-type.md

Unverified intake.

## Observation

`tsconfig.hooks.json:17-20` excludes tests, and `tsconfig.tests.json` exists but no package.json script runs it. Two live cases (lessons at LESSONS.md lines 85 and 90 at HEAD):
- `.claude/hooks/tests/harness/satellite-config-fixture.ts:9` types the `sites` override as the consumer view, which hides excess-property errors.
- `.claude/hooks/tests/gates.test.ts:13` imports `type Gate` from `../infrastructure/gates`, which does not export it (it only imports it from `../types`).

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 85 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

`tsconfig.hooks.json`, `tsconfig.tests.json`, package.json typecheck scripts

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: Tamdoma/tamdoma-framework#668

# Permanent scripts under .claude can hardcode an issue or leaf slug path and no check notices

Source: Tamdoma/tamdoma-framework#668
URL: https://github.com/Tamdoma/tamdoma-framework/issues/668

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-23-leaf-path-hardcoded-in-script.md

Unverified intake.

## Observation

`verify-variant-parity.ts` selfTest once wrote under `.temp/homepage-variant-process/variant-code-carry/`. That site now uses mkdtemp, but no blocking check scans script sources for slugs from `issues/`, so a new script can repeat it.

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 112 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

`.claude/**` scripts

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: Tamdoma/tamdoma-framework#669

# Proof commands written as bun test .claude/... run no test on Bun 1.4.4

Source: Tamdoma/tamdoma-framework#669
URL: https://github.com/Tamdoma/tamdoma-framework/issues/669

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-03-bun-hidden-test-path.md

Unverified intake.

## Observation

`bun test .claude/hooks/tests/secret-field-registry.test.ts` on Bun 1.4.4 treats the hidden-directory path as a filter, runs no test and prints a note to use `./.claude/...`. Plans and briefs still publish proof commands without `./`, which then prove nothing.

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 174 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

plan and brief proof commands

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: Tamdoma/tamdoma-framework#670

# createReplayConsumer ships replay tests and fixtures inside every capture consumer

Source: Tamdoma/tamdoma-framework#670
URL: https://github.com/Tamdoma/tamdoma-framework/issues/670

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-08-capture-child-reads-replay-test.md

Unverified intake.

## Observation

`.claude/workflow/scripts/lib/satellite-replay-consumer.ts:180-236` archives HEAD with every test included and strips nothing. 39 files use the helper. Only the pitch spine driver deletes its test. A live child can read the assertions that judge its own recording.

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 206 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

`satellite-replay-consumer.ts`

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: Tamdoma/tamdoma-framework#671

# Test files register process.on('exit') cleanup that bun test never runs

Source: Tamdoma/tamdoma-framework#671
URL: https://github.com/Tamdoma/tamdoma-framework/issues/671

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-15-bun-test-never-runs-exit-handlers.md

Unverified intake.

## Observation

bun test never runs process exit or beforeExit handlers. These files still register exit-handler cleanup: `.claude/hooks/tests/validate-handoff-schema.test.ts:1838,3356`, `.claude/hooks/tests/context-embed.test.ts:114`, `.claude/skills/dev-build-astro/test/composition-page-map.test.ts:33`, `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:21`. Scratch roots leak. biome.json has one plugin (file-url-pathname.grit) and no rule for this.

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 235 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

hook and skill test files

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: Tamdoma/tamdoma-framework#672

# cases.json declared argv patterns can drift from the recorded case.json argv

Source: Tamdoma/tamdoma-framework#672
URL: https://github.com/Tamdoma/tamdoma-framework/issues/672

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-16-cases-json-argv-drift.md

Unverified intake.

## Observation

`.claude/skills/_shared/scripts/recording-replay.ts:124,132` prefers the declared pattern (`decl?.argv ?? found.json.argv`). No check compares each declared pattern with its own recording's argv, so a drifted slot fails replay with recording-missing.

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 242 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

`recording-replay.ts`, cases.json files

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: operator door session 2026-11-17

Message 1 (/chart-issues arguments, 2026-11-17 door t1xr):

There are 44 issues that I just pulled. Look into them, consolidate them into their own categories, and then chart them out. Use the following consultants: Slot B should be Pi with GPT 6.2 Astra from OpenAI on high effort. Slot C should be agy with Gemini 4 Carbon on high. Slot D should be Claude Fable 5.2 medium effort and slot E should be Pi with default model (Muse Wonder Full 1.0 high). Full autopilot mode.Even the signposts.

Message 2 (2026-11-17, mid-turn):

When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next.

Message 3 (2026-11-17, mid-turn):

"Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf.

Message 4 (2026-11-17, after interrupting the signposts wait):

Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems.

## Agent findings

Reproduced at head (full record: slots/map-merged.md, slots/final-check-{B,C,D,E}.md):

- #633: 17 core lanes under `bun run --parallel`, no job limit in Bun 1.4.4; `write-satellite-content` verification runs `framework:verify` in client runs; literal runner pins in `run-with-root-state-guard.test.ts`; `framework:update` refuses or overwrites a consumer `package.json` edit. Memory failure not reproduced on the 123 GB host.
- #665: hook tests outside every typecheck; 695 errors in 128 files under strict hooks options; `tsconfig.tests.json` unrun and `strict:false`; `@types/@types` self-link breaks `hooks:typecheck` (TS2688).
- #668: named site fixed by 56d3da3276; live sibling `capture-shared.ts:49`.
- #669: bare `.claude/` path exits 1 alone, skipped with exit 0 in a mixed command; `normalizeTestArg` counts it covered.
- #670: consumers archive the whole revision; committed recordings show children reading judges or prior outputs.
- #671: exit handlers never fire under `bun test`; three files leak temp roots.
- #672: 0 drift in 53 declarations; a phantom slot gives a false pass (B probe).
