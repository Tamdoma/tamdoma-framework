# Proposed final shape: test-proof-integrity, A's autopilot picks

Round: map forks F1-F6 plus split, after map-merged.md and map-rebuttal-{B,C,D,E}.md. Main moved to `08e322db25` during the exchange. Lines marked **[corr]** are corrections taken from the rebuttals.

## F1 verify-relief (#633) — pick
1. Remove framework-development verification commands from skill text a client run follows: `write-satellite-content/SKILL.md` `## Verification` lines that run `skills:scan`, `hooks:typecheck`, `framework:verify` **and the `bun .../test/content-weaver-contract.test.ts` line [corr D R2]**; `design-bootstrap-image-slots/kit/quickref.md`, `dev-cf-pages-deploy/kit/quickref.md`. Text already scoped "from the framework repository" (`meta-create-skill`, `test-audit-technical-seo`) stays [corr D R2]. Still catching framework defects: merge verify on every framework commit; the skill keeps its gates step.
2. **[corr C R1, E R1]** A consumer edit to `package.json` is refused or overwritten by `framework:update`, so pin deletion alone gives no knob. `run-verify-stages.ts` runs each stage's member scripts itself with at most `TAMDOMA_VERIFY_JOBS` running at once; unset means every member at once (today's behaviour). No computed default: the per-lane memory is unmeasured, so a default like 4 or `MemAvailable/3.5 GiB` has no named source (standing-design bound rule). Members, exit codes and `--no-exit-on-error` behaviour unchanged.
3. Literal runner-string and script-name pins in `run-with-root-state-guard.test.ts` and `verify-aliases.test.ts` are replaced by behaviour checks (lock 4a): with a limit of 2, no more than 2 members run at once, all run, a failing member's exit code survives.
- Rejected: sequential baseline (B; ~3.8x merge time on the merge host), automatic memory cap (C; unmeasured divisor), no runner change (A,D; consumer cannot use it).

## F2 test-typecheck (#665) — pick
- `hooks:typecheck` covers every `.ts` under `.claude/hooks/` including `tests/` and fixture scripts, at the existing strict options, with `types` pinned (removes the local TS2688 class). `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json` and `hooks:typecheck:state-fixtures` are deleted, and the pin test "hooks core includes the focused strict fixture-helper check" goes with them **[corr D R6]**. The repair set is whatever that program reports at the leaf's base, not a budgeted number **[corr B R2, E R3b]**. Errors are fixed at the type or the data, never by a new `as unknown as` or `@ts-ignore`; the reviewing seat reads the diff for that.
- **[corr C R2]** Harness-only is rejected: `satellite-config-fixture.ts` compiles clean alone, and the seed's error shows only at test-body call sites (`orchestrator-wrapper.test.ts:33,93`); test bodies also carry stale keys Bun ignores (`deliverable-verification.test.ts:388`, `handoff-resolver.test.ts:450`).
- Skill tests stay out (operator decision in skills-typecheck, 2026-11-14); recorded under Off route.
- Standing dissent: E (harness only).

## F3 blind-consumer (#670, #668 instance) — pick
- One exclusion list exported once and used by both `createReplayConsumer` and `createAcceptanceConsumer`: `issues/`, `learnings/`, `.claude/hooks/tests/`, every `*.test.*` file, and the capture-spine recording trees named by the plan from the drivers that write them (C: `test-audit-backlink-portfolio/kit/fixtures/recordings/`, `test-audit-technical-seo/kit/fixtures/recordings/`) **[corr C R3, D R1]**. No name-pattern strip of `test/` or `fixtures/` (production scripts read `fixtures/` at runtime, D R1).
- **[corr E R4, C R3]** The consumer gets no `bunfig.toml` test preload pointing at a stripped file (drop the line or the file), so `bun test` in a consumer does not die with `preload not found`.
- Named couplings staged, not kept: `offlineLedgerInitSpawn` preload resolved outside the consumer's stripped set, backlink `seedTechPack` builder run from the framework root, composition-spine stage-6 inputs staged.
- The per-driver strip lists are deleted.
- **[corr E R8]** `capture-shared.ts:49` absolute chart path resolves from the file's own `ROOT`, closing #668's live instance.
- Contaminated committed recordings (C) are not recaptured (no paid calls); recorded only, with B R3's note that parent replay of those bytes is not evidence of an unassisted capture.
- Rejected: input-only allow-list tree (B; every skill read becomes a declared input, a larger change than the proven judge set), narrow `hooks/tests`-only (E; misses kit recordings and other test files).

## F4 exit-cleanup (#671) — pick
- Fix the three leaking files (`composition-page-map.test.ts`, `css-layer-imports.test.ts`, `verify-form-delivery.test.ts`) to `afterAll`, delete the three dead `process.on('exit')` lines beside working teardown, and register `validate-handoff-schema.test.ts`'s route-fixture cleanup before it writes into the checkout **[corr C]**. `createFixtureRoot` unchanged **[corr C R4, E R5]**.
- No lint rule: lock 3a, "a lesson-mined seed fixes its instance and adds no notices check" (B, D withdrew). Standing dissent: C, E.

## F5 test-path-args (#669) — pick [corr E R7]
- `verify-aliases.test.ts` `normalizeTestArg` strips `./`, so a package script arg `.claude/x.test.ts` (which Bun reads as a name filter, and in a mixed command skips silently with exit 0) counts as covered. Repair the existing coverage check: a hidden-directory bun-test arg without `./` is refused, naming script and arg. Live instruction lines under `.claude/` with the bare form are corrected; recording text is left as recorded **[corr B R6]**. The open leaf plan `built-link-orphans` is that leaf's (recorded only).
- One leaf of its own (different mechanism from F4).

## F6 declared-argv (#672) — pick
- `replayRecording` refuses when a loaded declaration does not match its own recording's argv with the existing `patternMatches`, naming case, declared and recorded argv. Stated limit **[corr B R5]**: a literal broadened into a slot still matches its recording and is not caught.
- Rejected: capture-owned pattern copy (B; adds a third copy, 53 files), close (D withdrew).

## Split
Six standalone issues, one leaf each, no dependency: verify-lane-limit, hook-tests-typecheck, blind-capture-consumer, bun-test-exit-cleanup, bun-test-path-args, declared-argv-refusal. Textual overlap only (package.json, run-with-root-state-guard.test.ts, verify-aliases.test.ts, validate-handoff-schema.test.ts).
