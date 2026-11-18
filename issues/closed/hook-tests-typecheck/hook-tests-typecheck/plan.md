# Plan: hook-tests-typecheck

Slot A plan.synthesis. Base measured at worktree HEAD `d96cde15e4` (merge-base with `origin/main` is `d96cde15e4dd56df4be5aad6db93b954631658f8`; `AKROGON_BASE` resolves to it).

## Measured at base

- Planned program (skills options + all `.ts` under `.claude/hooks/`, data trees excluded): 668 errors / 124 files (`npx tsc --noEmit -p` scratch config, kept log `check-tsc-leaf-program-baseline`); 656 with `allowJs: true`.
- Same options over today's include (production only, `**/tests/**` still excluded): **0 errors**. The `module`/`moduleResolution`/`types`/`lib` change breaks nothing in production. The one non-test error, `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts` TS7016, is fixed by `allowJs: true` (TS types the `.js` module from JSDoc), not by source edits.
- `types: ["bun"]` alone yields the identical 668 errors as `["bun","node"]`; bun types cover every node builtin used. Pin `types: ["bun"]` (mirrors `tsconfig.skills.json`).
- Fixture `.ts` at base: 47 kept files, 13 excluded (browser-policy 4, composition-spine/stage11-site 3, internal-gate-function/recordings 3, reader-consistency/project 1, schema-spine fixture-site+recordings 2).
- Grep at base for `hooks:typecheck:state-fixtures` / the two deleted configs: `package.json` (2 scripts + cheap + hooks:verify:core), `hooks-verify-chain.test.ts` member pin (line ~50), `run-with-root-state-guard.test.ts` pin test (line ~82). No other readers.
- `.claude/workflow` gains three test files now included (`scripts/test/*.test.ts` ×2, `scripts/fixtures/*/fixtures-verify.test.ts` ×1); they produce 0 errors.

## Decisions

- **D1** `tsconfig.hooks.json` adopts the skills option set: `lib: [ES2023, DOM, DOM.Iterable]`, `module: ESNext`, `moduleResolution: bundler`, `allowImportingTsExtensions: true`, `allowJs: true`, `types: ["bun"]`; keeps `forceConsistentCasingInFileNames`, `resolveJsonModule`, `paths.fontkitten`. Production effect: zero errors (measured).
- **D2** `include` unchanged; `exclude` becomes the five data trees only: `.claude/hooks/tests/fixtures/browser-policy/**`, `composition-spine/stage11-site/**`, `internal-gate-function/recordings/**`, `reader-consistency/project/**`, `schema-spine/{fixture-site,recordings}/**` written as two `schema-spine/fixture-site/**` + `schema-spine/recordings/**` lines (no brace globs; the same patterns must be parseable by `Bun.Glob` in verify-aliases). `.claude/workflow/**` test files stay in (0 errors at base).
- **D3** Delete `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json`, scripts `hooks:typecheck:state-fixtures` and its name inside `framework:verify:cheap` and `hooks:verify:core`; delete the pin test `hooks core includes the focused strict fixture-helper check` in `run-with-root-state-guard.test.ts` and the `hooks:typecheck:state-fixtures` member in `hooks-verify-chain.test.ts`'s core list.
- **D4** `satelliteConfigFixture` stays `sites?: SatelliteNetworkConfig['sites']`; the fix lands at the type: add the schema-complete optional fields callers pass (`working_title`, `persona_angle`, `target_keywords`) to `SatelliteNetworkConfig['sites'][number]` in `satellite-ledger.ts`. No new boundary-schema type (design: a hand-written type is a second schema copy). `orchestrator-wrapper.test.ts:93` literal missing `site_type`/`domain` is fixed at the data (add the required fields the schema demands). The `as never`/`as typeof fetch` class of errors is fixed by restructuring (`Object.assign`/`export {}` marker), never a new cast — criterion 6.
- **D5** verify-aliases retirement rule: new pure predicate `retiredCoveredBySurvivor(retiredFiles, survivorFiles, stillThere)` plus `tscProgramFiles(config, files)` and `tscProjectConfigArg(body)`; wired into the `missingNames` loop as `retiredUnderSurvivingTscProject(base, name, current, closureRoot, tree, baseTree)` which resolves the retired step's `-p` config from the **base** tree and each surviving `tsc -p` step's config from the **worktree**, then excuses `name` when a survivor covers every retired-program file still in the worktree. `retiredUnderSkillsTypecheck` keeps its file-args case unchanged. The real check then passes with `AKROGON_BASE` at base because retired `tsconfig.hooks-tests-fixtures.json`'s 5 files sit inside worktree `tsconfig.hooks.json`'s program.
- **D6** Lessons retire per the leaf: delete the two `LESSONS.md` lines (2026-09-13 fixture-helper, 2026-09-14 type-import) and append `Applied <date> by <commit>: hook tests compile under hooks:typecheck` to both history files.
- **D7** No credentials needed (`env_names: []`, no `Missing:` lines, `grants: []`). No paid ops.

### Design-vs-brief notes

- Brief says fixture scripts stay in; design correction restates it as every non-data `.ts` under `tests/fixtures/` including the 12 files outside `*/scripts/` — plan follows the design (47 files, measured).
- Design Open-for-plan answers: option change alone = 0 production errors (D1); other readers of the deleted names = the three files in D3 (grep done at base).
- `no-network.ts` TS1375 fixed by adding `export {}` (design's module-marker option); its `as typeof fetch` TS2352 is fixed without a new cast (D4).

## Read-first paths

- `docs/reference-index.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- `package.json` scripts lines 8, 181, 191–197
- `tsconfig.base.json`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json`
- `.claude/hooks/tests/verify-aliases.test.ts` (missingNames block, `retiredUnderSkillsTypecheck`, `tscFileArgs`)
- `.claude/hooks/tests/hooks-verify-chain.test.ts` (~line 42–60), `.claude/hooks/tests/run-with-root-state-guard.test.ts` (~line 82)
- `.claude/hooks/tests/harness/satellite-config-fixture.ts`, `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`SatelliteNetworkConfig` line 112–160)
- `learnings/LESSONS.md` lines 79, 83; `learnings/history/2026-09-13-fixture-helper-consumer-view-type.md`, `learnings/history/2026-09-14-test-type-import-unverified-export.md`
- Error census at base: kept log `check-tsc-leaf-program-baseline` (668 errors / 124 files; per-file counts in the implementation notes below are the shard source)

## Interfaces needed

- `retiredCoveredBySurvivor(retired: Set<string>, survivor: Set<string>, stillThere: (f: string) => boolean): boolean` — pure.
- `tscProgramFiles(config: {include?: string[]; exclude?: string[]}, files: string[]): Set<string>` — pure; include patterns without a glob get `/**/*` appended; `.d.ts`/`.ts` only.
- `tscProjectConfigArg(body: string): string | undefined` — returns `-p`/`--project` value; also accepts `-p=cfg` form.
- `retiredUnderSurvivingTscProject(...)` — orchestrates `manifestAt`-style config reads on base/worktree trees; wired beside `retiredUnderSkillsTypecheck` in the `missingNames` loop.
- `configAt(ref: string, configPath: string)` helper mirroring `manifestAt` for tsconfig JSON (worktree read or `git show`).

## Waves

Serial within a unit; restart boundary = one unit commit. Max 3 units per wave; each unit owns disjoint paths.

**Wave 1 — config ground truth (1 unit; everything else proves through its artifacts)**

- U1 tsconfig+scripts: `tsconfig.hooks.json`; delete `tsconfig.tests.json`, `tsconfig.hooks-tests-fixtures.json`; `package.json` (drop `hooks:typecheck:state-fixtures`, fix `framework:verify:cheap`, `hooks:verify:core`); `.claude/hooks/tests/hooks-verify-chain.test.ts` (member list); `.claude/hooks/tests/run-with-root-state-guard.test.ts` (delete pin test).

**Wave 2 — machinery + fixture type (3 units, independent paths)**

- U2 verify-aliases rule: `.claude/hooks/tests/verify-aliases.test.ts` only (new helpers + missingNames wiring; new cases already committed red at `405986366d`).
- U3 satellite site type: `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`; `.claude/hooks/tests/harness/satellite-config-fixture.ts` (only if its own errors need it); `.claude/hooks/tests/orchestrator-wrapper.test.ts` (line-93 literal data fix only).
- U4 heavy shard A (169 err): `tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts` (94), `effort-failures.test.ts` (75).

**Wave 3 — heavy shard B (3 units)**

- U5 (103): `validate-handoff-schema.test.ts` (44 — invalid inputs typed as the boundary input type, e.g. `unknown`, not cast), `extension-selection-flow.test.ts` (28), `phase-actor.test.ts` (20), `context-embed.test.ts` handoff literal (1) minus the excluded exit-handler lines.
- U6 (103): `manual-phase-close.test.ts` (17), `resolve-gate.test.ts` (14), `phase-advance-decisions.test.ts` (13), `composition-spine.test.ts` (13), `batch-library-map.test.ts` (13), `parallel-execution-rule.test.ts` (12), `phase-aware-residue.test.ts` (11), `handoff-resolver.test.ts` (11). Note `resolve-gate`/`manual-gate-entry` `P1Result`/`BlueprintEntryResult` errors are data fixes; `resolve-gate` `result` used before `await` fixes at the call.
- U7 (99): `media-intake-spine.test.ts` (11), `context7-connector.test.ts` (11), `validation-profile.test.ts` (10), `client-voice-spine.test.ts` (10), `selection-fields.test.ts` (9), `registry-path-normalization.test.ts` (9), `hook-state.test.ts` (9), `site-media-publisher.test.ts` (8), `satellite-trial-ledger.test.ts` (8), `browser-path-policy.test.ts` (8), `slot-dispatch.test.ts` (7).

**Wave 4 — long tail (3 units)**

- U8 mid tail (~95): all `.test.ts` files with 3–6 errors: `satellite-live-replay-batch-phase`, `phase-advance-replays`, `manifest-enforcement`, `ia-spine`, `csp-spine`, `step-commit-baseline`, `skill-invocation-guard`, `republish`, `record-design-step-timing` (plus its `type ReplayConsumer, SessionRecord` import — re-export or import the real path in `run-satellite-live-replay.ts`), `parallel-with-phase-flow`, `declared-output-window`, `validate-parallel-execution`, `photo-intake-optimizer`, `mockup-bundle`, `backlink-audit-spine`, `scratch-root-inventory`, `refine-writer-sync-gate`, `recording-driver-cleanup`, `producer-consumer-bindings`, `phase-capture`, `contracts-verify`, `check-shape-inline-trace`, `agent-ledger`, `writer-proof`, `wireframe-readers-move`, `step-commit`, `step-commit-retry-ownership`, `session-lease-replay`, `scan-section-shape-alignment`, `retirement-signals`, `residue-gate-runner`, `motion-probe-judgment`, `manual-gate-entry`, `internal-gate-function`, `heading-only-ref`, `fixture-weave-recorder-repair`, `effort-evidence-reconcile`, `blueprint-resolution`, `blueprint-checkpoint-cadence`.
- U9 singles (~45): every `.test.ts` with exactly 1 error including `gates.test.ts` (import `type Gate` from `'../types'`), `verification-gates` (`as ParsedHandoff` → `as unknown as ParsedHandoff` — *existing* cast widening is not a "new" cast; alternative: build the object through `JSON.parse`), `deliverable-verification`, `admission-tail-reads`, plus `test-satellite-network-paths.ts` (criterion-2 class: sites literal fields now legal under D4's widened type).
- U10 fixture non-test files (16): `fixtures/backlink-audit-spine/scripts/no-network.ts` (`export {}`, fetch cast fix), `fixtures/schema-spine/scripts/capture.ts`, `fixtures/client-voice-spine/scripts/capture-landing.ts`, `fixtures/client-voice-spine/scripts/capture-topic-facts.ts`, `fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts`, `fixtures/client-voice-spine/review-plants.ts`, `fixtures/composition-spine/scripts/capture-landing-composition.ts`, `fixtures/context-acceptance/scratch-hook.ts`, plus any fixture `.ts` that re-errors after U1 lands; and `learnings/LESSONS.md` + both history files (D6).

## Done-criteria → observations

Each criterion names: the real boundary, before/after state, the product failure it catches, proof command, size, rerun trigger. Commands run through `akrogon run-check`.

**C1** — boundary: `tsc -p tsconfig.hooks.json` program membership. Before: `**/tests/**` excluded; a `type` import of an unexported symbol (`gates.test.ts:13`) compiles nowhere. After: every `.claude/hooks/**/*.ts` file compiles at `strict` except the five data trees; the same file errors TS2459. Catches: hook tests silently drifting from the modules they exercise. Proof: `bun run hooks:typecheck` green on leaf head + `npx tsc -p tsconfig.hooks.json --listFilesOnly` listing (tests present, data trees absent) in `implementation/report.md`; the `gates.test.ts` fail is B's planted check, not a leaf artifact. Size: seconds; rerun: any `tsconfig`/`include` edit or leaf rebase.

**C2** — boundary: `satelliteConfigFixture` parameter type vs callers' schema-complete literals. Before: `SatelliteNetworkConfig['sites']` element lacks `working_title`/`persona_angle`/`target_keywords` → TS2353 at `orchestrator-wrapper.test.ts:33`, `satellite-config-gate.test.ts:81`, `test-satellite-network-paths.ts:39`. After: widened element accepts them; no cast at call sites. Catches: the consumer-view type under-modeling the schema (the retired lesson). Proof: `bun run hooks:typecheck`; B reads `satellite-ledger.ts` `sites` element and sees the optional fields. Size: seconds; rerun: edits to `satellite-ledger.ts` or fixture.

**C3** — boundary: `tsc` typeRoots resolution without `types` pin. Before (charting, slot C/D/E): stray `node_modules/@types/@types` self-link → TS2688. After: `types: ["bun"]` ignores non-pinned folders. Catches: checkout-local node_modules dirt failing the typecheck. Proof: leaf report shows `mkdir node_modules/@types/@types` (empty dir) + `bun run hooks:typecheck` still green on leaf head. Size: seconds; rerun: `types`/include changes.

**C4** — boundary: `verify-aliases` `missingNames` loop with `AKROGON_BASE` at the pre-change revision. Before: removed `hooks:typecheck:state-fixtures` reports a missing base name (no `tsc -p` retirement rule). After: excused iff a surviving `tsc -p` step covers its surviving files; a covered-file gap still names it. Catches: verify coverage silently lost when a `tsc -p` step is retired. Proof: `env AKROGON_BASE=<base> bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` — the two committed cases (good + broken set-math, `-p` expansion) plus the real manifest pass. Red evidence recorded: `check-verify-aliases-retirement-red` (2 fails, `ReferenceError` on missing helpers). Size: seconds; rerun: edits to `verify-aliases.test.ts`, `package.json` scripts, or any `tsconfig.*.json`. Condition traced: the exemption reads the **base** config for the retired project and the **worktree** config for survivors — a worker who reads the worktree for both would excused-check against a deleted config; the committed cases pin set-membership on both directions (present-but-uncovered → false; deleted-file-only → false), and U2's diff review checks the ref args.

**C5** — boundary: `bun test` runner over hook tests. Before/after: same suite green; the type fixes must not change runtime behavior. Catches: a "type fix" that edits test data or code paths. Proof: `bun run hooks:selftest` on leaf head. Size: minutes; rerun: every wave end.

**C6** — boundary: leaf diff text. Proof: reviewing seat greps the diff for `as unknown as`, `as any`, `@ts-ignore`, `@ts-expect-error` additions. Size: seconds. (Widening an *existing* `as X` to `as unknown as X` is itself an added `as unknown as` — U9 note: `verification-gates.test.ts` must instead build the literal so `as ParsedHandoff` compiles, e.g. via the real schema fields or `JSON.parse`; do not widen the cast.)

**C7** — boundary: `learnings/LESSONS.md` + two history files. Proof: diff removes the two lesson lines and appends the `Applied` line to both history files. Size: seconds. Rerun trigger: union-merge pitfall (`.gitattributes merge=union`) — merge seat rechecks the two lines absent after rebase (design's standing note).

## Condition traces (D-decisions vs criteria)

- D1 options change: could break C1/C5 via `allowJs` pulling `.js` into the program → measured 0 new errors; `hooks:selftest` proof covers runtime parity.
- D2 exclude list: could break C1 by over-excluding kept fixture scripts → `--listFilesOnly` listing in the report names kept `*/scripts/` files present; condition case: broken direction covered by C4's `retiredCoveredBySurvivor` (a narrowed surviving program still reports the missing name).
- D3 script deletion: could break C4 by leaving dangling references → `hooks-verify-chain` member list and `run-with-root-state-guard` pin updated; `framework:verify:cheap` no longer names the script; the verify-aliases real run is the case that fails on violation.
- D4 sites widening: could break C2 by over-widening (index signature `[k:string]:unknown` accepts anything including garbage) → fix adds named optional fields only; the `orchestrator-wrapper` literal missing required `site_type`/`domain` is data-fixed so a schema-required field stays required. Traced: `satelliteConfigFixture` writes `config.sites = overrides.sites` directly, so the parameter type is the last type check before the JSON hits disk — widened element is the correct boundary.
- D5 rule: could break C4 by exempting a genuinely dropped step → the `stillThere` filter and survivor coverage cases pin both directions; the all-files-deleted case stays owned by `runsOnlyDeletedFiles` (predicate returns false on empty surviving set).
- D6 lessons: could regress under `merge=union` → noted for merge seat; no plan-side case exists (merge-time condition).

## Verification

Committed red evidence: `check-verify-aliases-retirement-red` — 2 new cases fail `ReferenceError: retiredCoveredBySurvivor is not defined` / `tscProgramFiles is not defined` (test commit `405986366d`).

Per-wave (worker): `npx tsc --noEmit -p tsconfig.hooks.json` must report zero errors in owned files; `bun test --isolate` on owned `.test.ts` files.

Leaf-level (implement end): `bun run hooks:typecheck`; `env AKROGON_BASE=$(git merge-base HEAD origin/main) bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`; `bun run hooks:selftest`; `npx tsc -p tsconfig.hooks.json --listFilesOnly` for the report listing; C3 stray-`@types` run.

## Docs

One affected doc line: `.claude/hooks/AREA.md` "Commands" — `bun run hooks:typecheck` description now covers tests (update the line to say it typechecks hooks including `tests/`). No other agent/human docs affected.
