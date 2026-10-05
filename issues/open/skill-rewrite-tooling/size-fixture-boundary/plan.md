# Plan: size-fixture-boundary

Move the four write-batch-size-dependent cases onto a fixed-size fixture worker exercised through a copied `.claude/` tree, so a valid shorter rewrite of write-batch, write-content, `_shared/libraries/humanizer-contract/INDEX.md` or `_principles/principles-write.md` can never break the suite. No production code changes.

## Decisions

D1. Fixture pair `size-fit-batch` (worker) + `size-fit-parent` (parent), shaped like write-batch/write-content: worker SKILL.md carries `batch.parent`, `batch.libraries`, `batch.units: { service-page: units/service-page }`, `batch.repairs: { violations: targeted/violations }`, `batch.reads` identical to write-batch (`create: [spec_path]`, `review|repair: [spec_path, path]`), no `inject`, `model: claude-sonnet-5-5` + `effort: high` (matches a batch-slot-pool group for `workerPoolCapacity`), `argument-kind: handoff`, `output-type: log`, body with exactly 10 `!`...inject-context...--page 1..10` ascending lines. Parent carries `libraries/size-pad.md`, `subroutines/units/service-page.md`, `subroutines/targeted/violations.md`. The `size-` prefix means `principles-size.md` does not exist, so the principles branch contributes nothing — no pin file needed (resolves B D5).

D2. Pad target: shared render S ≈ 80,000 chars. Measured window (real tree, `buildSlotRender` + `pageBodies` on repair-shaped items, +56,876 per item, +~16K envelope on first): the 3-then-2 split and the singleton refusal both hold iff 35,612 < S < 92,488; the eq case needs S > ~26K; the slot case needs a fixed worker body of a few KB. 80K sits mid-window. `size-pad.md` states this target and the [35,612, 92,488] constraint in a header comment; pad prose is wrapped at ~60 chars/line (a line >= PAGE_USABLE would trip `line-over-page` instead of `context-over-limit`).

D3. Copy mechanism: `fs.cpSync` the whole `.claude/` tree into `mkdtemp` under the worktree's gitignored `.temp/size-fit-<case>/` (dependency resolution via ancestor `node_modules`), install the fixture pair under `<copy>/.claude/skills/`, `git init -q` in the copy root (batch-lane.ts:36 and check-batch-reads resolve REPO via `git rev-parse`; verify `rev-parse --show-toplevel` prints the copy root). Fixture data lives under `<copy>/.temp/`. Env for in-process copied modules: `CLAUDE_PROJECT_DIR=<copyRoot>`, `resetRepoRootCache()` on the copy's repo-paths, `setTestSpecRoot` to a per-test mkdtemp spec root; all restored in `afterAll`. Spawned CLIs run `bun <copy>/...` with `cwd: copyRoot` and inherited env.

D4. Shared helper inside the owned fixture tree: `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` exports `makeSizeFitCopy(): { copyRoot, cleanup }` performing copy + fixture install + `git init`, and `pinCopyEnv`/`restoreEnv` helpers. No separate harness file (B D2).

D5. Cases moved (4, rebuttal consensus): slot-render-fit test (`slot-render-fit.test.ts:14-56`); batch-size-fit `fit pages equal` (`:176`), `repair cuts batches` (`:317`), `repair refuses a singleton oversize unit` (`:339`). Everything else in batch-size-fit (WORKER_UNITS sized-pool loop, design-variant cases, fat worker, line-over-page, runtime-data, batch-type scoping) and `context-paging-walk.test.ts` stay on the real tree untouched.

D6. Boundary premises asserted, not assumed: worker context <= 10 pages while render > 10 (slot); each eq batch pages >= 2, not `===` (B D3 correction); the 3-item repair candidate fits while the 4-item candidate refuses (documents why the split is 3+2); the singleton big1 render exceeds the limit. Padding is literal and fixed once — never resized at runtime until tests pass, never derived from the partitioner under test.

D7. Named breaks run on scratch mutations of copied production code (not PAGE_COUNT, which the tests import): (a) disable `checkFit`'s `context-over-limit` push -> slot block assertion fails; (b) corrupt fit's reported `pages=` value -> eq independent render comparison fails; (c) force the repair cut after 2 items -> 2+2+1 violates `r1,r2,r3` / `r4,r5`. Each run once, recorded with the mutation, discarded.

D8. Criterion-1 proof (design K3 size-test rule): two disposable copies of the leaf tree with identical shortened production text — one running the base (old) tests, one running the repaired tests. Shorten rendered surfaces (worker body, parent kit/libraries, principles) while preserving valid frontmatter and 10 ordered inject lines. Old tests must fail; repaired tests must pass. Record paths, transforms, and failing assertion names. No missing-file/malformed-frontmatter failures count as evidence (B F2).

D9. slot-render-fit imports every module it uses from the copy via `await import(<copy path>)` (context-build, context-pages, paths, hook-state, normalize, handoff-schema rule) so module state is one set. Loop bound stays 2000 items (crossing at S=80K lands ~item 1,500; widen only if measurement demands). Requires the `reason=context-over-limit` block specifically and keeps the claimed-slot identity assertion.

## Read-first paths

- `.claude/hooks/tests/slot-render-fit.test.ts`, `.claude/hooks/tests/batch-size-fit.test.ts`
- `.claude/skills/_shared/scripts/context-build.ts` (root anchor :15, buildSlotRender inject-line contract), `context-pages.ts` (PAGE_SIZE/USABLE/COUNT, checkFit, pageBodies), `batch-lane.ts` (`REPO` at :36, emitHandoffs backstop, repair chunking), `batch-size-fit.ts` (fitSlot/probeFit/refusalLine), `check-batch-reads.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts` (dispatch-time fit at ~:1671, `skillBuildable`/`buildSeesProjectDir` gates)
- `.claude/hooks/infrastructure/{paths.ts, hook-state.ts, skill-registry.ts, enforcement/normalize.ts, enforcement/rules/handoff-schema.ts}`, `.claude/skills/_shared/libraries/repo-paths/index.ts` (`resetRepoRootCache`, `TEST_SPEC_ROOT_ENV`)
- `.claude/skills/write-batch/SKILL.md` (fixture shape source), `.claude/skills/_shared/constants/batch-slot-pool.json`
- `.claude/hooks/tests/context-paging-walk.test.ts` (:293 real-fit coverage stays), `bunfig.toml` (preload sets TAMDOMA_TEST_SPEC_ROOT)
- `learnings/LESSONS.md` (2026-09-30 git-fixture-temp-parent — inverse trap confirms `git init` need; 2026-09-13 bun-test `./` prefix)

## Interfaces

- `size-fit-copy.ts` -> `{ makeSizeFitCopy(): { copyRoot: string; cleanup(): void }; pinCopyEnv(copyRoot, specRoot): () => void }`
- Fixture install copies `.claude/hooks/tests/fixtures/size-fit/{size-fit-batch,size-fit-parent}` -> `<copy>/.claude/skills/`.
- Test files import the helper via `./fixtures/size-fit/size-fit-copy`.

## Waves

### Wave 1 — fixture + helper (1 unit)

W1. Fixture tree and copy helper.
- Owns: `.claude/hooks/tests/fixtures/size-fit/size-fit-batch/SKILL.md`, `.../size-fit-parent/SKILL.md`, `.../size-fit-parent/libraries/size-pad.md`, `.../size-fit-parent/subroutines/units/service-page.md`, `.../size-fit-parent/subroutines/targeted/violations.md`, `.../size-fit-copy.ts`.
- No shared test resource; no prerequisite.
- Criterion: helper produces a copy where `git rev-parse --show-toplevel` == copyRoot and `skillBuildable('size-fit-batch')` on the copy's context-build is true.

### Wave 2 — test repairs (2 units, need W1)

W2. slot-render-fit.test.ts rewrite onto the copy + fixture worker.
- Owns: `.claude/hooks/tests/slot-render-fit.test.ts`. Prerequisite: W1.
- Criterion 2 (slot half): `reason=context-over-limit` block fires on the fixture worker; premise asserts hold.

W3. batch-size-fit.test.ts: move the three cases (eq, repair split, repair singleton) onto the copy + fixture worker.
- Owns: `.claude/hooks/tests/batch-size-fit.test.ts`. Prerequisite: W1. Shares no mutable state with W2 (separate copy roots, separate files) -> same wave.
- Criterion 2 (batch half): all boundary assertions hold on current code.

### Wave 3 — proofs (implementation-phase activity, no new files)

W4. Criterion-1 scratch proof (D8) and named-break proofs (D7), recorded in the implementation report; final test/assertion counts recorded vs baseline (24 tests / 133 expects).

## Done-criteria -> proof

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 2 (current code passes) | `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts` | any broken boundary/premise assertion | seconds | every fixture/helper/test edit |
| 2 (named breaks) | scratch mutations per D7 (a)(b)(c) | tests that pass vacuously | minutes | after final assertions/size choices change |
| 1 (shortened text) | two scratch copies per D8: base tests on shortened tree fail, repaired tests on identical shortened tree pass | fixture still coupled to real text | minutes | after final size/pad or case-selection change |
| counts | compare test+expect totals vs baseline 24/133 | vacuous case removal | seconds | final |
| real-fit coverage kept | `bun test --isolate ./.claude/hooks/tests/context-paging-walk.test.ts` | accidental edit to shared coverage | seconds | final |
| suite | `bun run hooks:selftest`; then `bun run hooks:parity`, `bun run contracts:verify` | cross-test breakage, contract drift | minutes | final |

Restart boundaries: each targeted test file run is independent; scratch proofs are independent commands; a failed scratch run does not require redoing prior passes.

## Docs

No agent or human doc is affected. The fixture's size contract lives in `size-pad.md` and test comments; proof results go to the implementation report.

## Implementation notes

2026-10-05: the parent fixture SKILL.md must declare `context_loading` (e.g. `always: { libraries: [] }`). `context-build.ts` reads `batch.libraries` only inside the `context_loading` branch; without it the parent's `libraries.required` fallback is used and `batch.libraries` (the pad) is silently dropped. Verified by reading `context-build.ts` ~:230. This refines D1/D2, no locked decision changed.

## Open limitation

Exact pad length and the slot crossing item index are fixed at implementation time against the real pager (mid-window target keeps margin); the fixture proves limit/split enforcement, not prose quality of future rewrites.
