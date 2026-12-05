# Intake: lean-tests

## Scope

Test estate and merge verify (split chart 3): make the main proof a small set of fast, cheap headless end-to-end tests, keep deterministic tests only where they decide something objective (lint, types, schemas and similar), take wording and source-shape pins out, shrink big fixtures, and take the 26 frozen satellite renderer versions out of verify while the renderers and their pins stay (split 3a). Full verify at merge stays (4a). Lowers merge reds for every later chart.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1015 (added at the handoff review 2026-12-04, operator "3b")

- Operator: 2026-12-03 split reply "1a | 2a | 3a | 4a |" (issues/chart/framework-lean/forks/split.md), chart 3 of 13, and Q3 answer 3a
- Operator: 2026-12-03 signposts reply 4a with its addition, and the eleventh-message correction (issues/chart/framework-lean/forks/signposts.md, verbatim copy in forks/signposts.md)
- Operator: 2026-12-03 eleventh and twelfth messages, verbatim in issues/chart/framework-lean/INTAKE.md
- Chart: lean-scoreboard Off route constraint for lean-tests (issues/chart/lean-scoreboard/CHART.md)

## Source: operator 2026-12-03 (split, chart 3)

3. lean-tests: test estate and merge verify, renderer versions out of verify (3a)

## Source: operator 2026-12-03 (split Q3 as taken)

3. The 26 frozen satellite renderer versions (51 MB) tested on every verify. (a, rec, A and B) The test chart takes them out of verify; the renderers and pins stay.

## Source: operator 2026-12-03 (signposts 4a as taken)

4a - The deterministic code only goes where the deterministic code is actually useful and augments the probabilistic nature of agents. It shouldn't stop or frustrate the process. It should stop behavior that can objectively be recognized like classification, yes or no booleans, exists doesn't exist etc. Do you understand?

## Source: operator 2026-12-03 (eleventh message)

I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests. Deterministic code and tests where it's actually needed, like we discussed. BUt kept to minimum and for important things like linting, etc.

## Source: operator 2026-12-03 (twelfth message)

[Image: sources/x-peter-albert-replies-2026-12-01.png] <- but only when needed so tokens aren't wasted for non-important things.

## Source: lean-scoreboard Off route (chart record, not operator words)

Constraint for lean-tests: step-bench reuses `.claude/workflow/scripts/lib/session-trace.ts` and the capture scripts `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts` and `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`; a cut there keeps the bench jobs running or moves them with it.

## Source: Tamdoma/tamdoma-framework#1015

# framework:rerun exits before retrying a beforeAll failure named (unnamed)

Source: Tamdoma/tamdoma-framework#1015
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1015

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-12-04-rerun-unnamed-setup.md

Unverified intake.

## Observation

During step-bench merge attempt c73b0e14-9dd2-46ba-9f7a-e6bd928853ec, verify run be796b9e-fd39-46fe-bf6f-a3c18b010404 on head ce270c16b2cf1228be44c50bf13c49896bd11fe8, the core suite reported one beforeAll failure as:

`end offer on_site via functions > (unnamed)`

The automatic `bun run framework:rerun` exited 1 before rerunning any test, with:

`no framework:verify bun test script holds a file naming: end offer on_site via functions > (unnamed)`

The originating failure was an Astro fixture build exit in end-offer.test.ts setup. The original build cause was not established. A manual narrow rerun on the same unchanged head passed all 11 tests in the affected suite.

## Location

`.claude/hooks/scripts/rerun-named-failures.ts:77-82` (`scriptsForTitle`), reached through package.json `framework:rerun`.

Originating suite: `.claude/skills/dev-build-emdash/test/end-offer.test.ts:203-208`.

## Reproduction

Observed once in the merge run above, using Bun 1.4.5. The recorded base is 6e98a3077e280d81e5dc5e35e1425b9b303200dc, and the head is ce270c16b2cf1228be44c50bf13c49896bd11fe8. No head/base product comparison was run for this retry-parser observation.

The rerun name file held the suite title followed by `> (unnamed)`, produced by the failed beforeAll hook. The configured automatic retry then failed in scriptsForTitle.

Kept evidence under issues/open/lean-scoreboard/step-bench/implementation/:
- check-verify-1796365859291-2059203.log: original full-suite failure.
- check-verify-1796365859451-2059203.log: automatic retry lookup exception.
- check-merge-red-end-offer-1796366012381-2554900.log: narrow retry, 11 pass / 0 fail.

Manual command that passed:
`akrogon run-check --name merge-red-end-offer -- bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/end-offer.test.ts -t 'end offer on_site via functions'`

## Expected behavior

An unnamed setup failure remains eligible for a retry of its owning test scope. The retry result should reflect the test process rather than fail because the runner-generated title has no literal test-name string in source.

## Urgency

Automatic merge retry cannot handle this observed failure shape, so an otherwise transient setup failure is handed to repair without a real retry. The manual narrow command above is the observed workaround. The step-bench implementation does not change this script, the EmDash suite, or its build helpers.

## Suspected cause

Supported hypothesis, agent: scriptsForTitle takes the last ` > ` segment, here `(unnamed)`, then requires a tracked test file to contain that segment literally. This yields no owner for a runner-generated setup label. main recognizes a different shape, `(unnamed) <script>`, only when that marker is at the start of the entire name.

Files read: rerun-named-failures.ts, package.json, end-offer.test.ts, helpers/offer-hub-end.ts, helpers/offer-hub.ts, and dev-build-astro/kit/emdash/local-dev.ts. These are repository sources, not installed or vendored copies.

Not inspected: other anonymous failure shapes emitted by Bun. This does not establish a cause for the original Astro build exit.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, own reports created since 2026-12-02 (limit 20) and keywords `rerun unnamed` (limit 8).

## Agent findings

- Shared map (issues/chart/framework-lean/slots/map-merged.md): 257 MB fixtures in 8,696 files under `.claude/hooks/tests/fixtures`; 3,760 byte-identical fixture copies (44.8 MB, B); 45 to 104 test files pin doc or source text (A, B, C counts differ by method); 188 `test*` package scripts; X4 settled: leaf runs `cheap`, merge runs `verify`; X5 (recorded transcripts) is a fork of this chart.
- Fix-loop baseline (issues/chart/lean-scoreboard/baseline/fix-loop.md, 2026-12-03): merge verify first-run red 50.7% non-satellite (k=102, n=201), final red 27.4%, red then green after rerun 23.4%; repair rounds 1.51 per merged non-satellite leaf, 0.46 of them from merge.
- `akrogon flaky` at session open: font-gate browser tests (7, 5, 3, 3, 2 runs), capture goto wait (10), `(script) test:variant-parity` (7), `(log gone)` 35.

## Source: watch relay, 2026-12-05 (operator's request), /home/ivan/.akrogon/watch/framework/verify-gate-relay.md

# Relay from the watch (t1xw), at the operator's request — 2026-12-05

## Operator's intent (their words, summarized)

The operator would rather not run `framework:verify` at all, if possible. They want the door and its consultants to check, independently, whether the full `framework:verify` is really necessary for the framework. If it is necessary, find how to run it only once per batch of merges **without changing akrogon at all**.

## Facts

- `issues/config.yaml`: `checks: cheap: bun run framework:verify:cheap`; `merge_checks: verify: bun run framework:verify`; `merge_covers: [cheap]`. Every leaf's land runs the full verify.
- `package.json:202` `framework:verify` = root-state guard + staged run: cheap, then core, then `rest-a`..`rest-d` (sequential slow suites: emdash-kit e2e, factory-update, satellite-network-plan, homepage-design, lighthouse-floor, renderer-sweep-gate and more).
- At 20:09 UTC today, satellite-content-test-audit's land ran it: load average 65 on 32 cores. `bun test --isolate --max-concurrency=20` with many tests starting `astro build`/`astro dev`, Playwright Chrome and `workerd` in parallel. The 3 planning seats added almost nothing.
- The open test-trim work lowers total cost (fewer tests), verify-lane-split targets wall time (could raise peak CPU), verify-collapse rewires commands. None caps CPU or changes how often the full suite runs.
- Value seen so far: the gate catches cross-area breaks before main goes red (e.g. tailwind-v4-guide's red base needed a consult case on 2026-12-04).

## The watch's general idea (not decided)

- O1: merge gate runs cheap + only the tests for the areas the leaf changed; the full suite runs nightly or every N merges. Breaks across areas surface later.
- O2: one full run per batch of ready leaves (akrogon already has batch merge logic — check whether framework config alone can use it).
- O3: cheap only at merge; full suite on a schedule. Cheapest, highest red-main risk.
- O4: keep it; rely on test-trim, verify-lane-split and verify-collapse.
- Separate: CPU cap during verify — lower `--max-concurrency` in the verify scripts, or a CPU limit on the run scopes.

The watch leaned toward O1 + a nightly full run. The operator's stated preference goes further: drop the full gate if the evidence allows.

## Ask

1. Brief the consultants and check for yourself: is the full `framework:verify` at merge necessary for this framework? What does it catch that `framework:verify:cheap` plus area tests would not? Use evidence (merge bounces, red-main incidents, verify-runs.jsonl, timings).
2. If it is necessary, find how to run it once per batch of merges using only framework-side config and scripts — no akrogon changes.
3. Bring the operator a recommendation, including the CPU-cap question.
