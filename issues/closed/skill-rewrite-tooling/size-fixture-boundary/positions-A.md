# Position A: size-fixture-boundary

## Recommendation

Move the three write-batch-size-dependent cases (`slot-render-fit.test.ts:14-56`, `batch-size-fit.test.ts:176` fit-pages-equal, `:317` repair-splits-3-then-2, plus the co-fragile `:339` singleton-oversize refusal) onto a fixed-size fixture worker `test-size-fit-batch` + parent `test-size-fit-parent`, executed against a full `fs.cpSync` copy of `.claude/` that has `git init` run in the copy root. The copy root lives under `.temp/size-fit/` (gitignored, ancestor-installed `node_modules` stays resolvable), and fixture data lands under the copy's own `.temp/` subtree.

## Why the three named cases (and the fourth) are fragile

Size equations, `PAGE_USABLE = 27871`, `PAGE_COUNT = 10`:

1. `slot-render-fit` (`:14-56`): `render = shared_context + worker_body - 9 inject lines`; `context = shared_context`. The block window has size `|worker_body| - ~1.3K`. A rewrite shrinking the write-batch SKILL.md body (5153 B) toward the per-item handoff growth makes the `renderCut > 10 && contextCut <= 10` window unreachable -> `fixture never crossed`. A rewrite shrinking shared context only moves `n`, it does not close the window.
2. `batch-size-fit` `eq` (`:176-221`): asserts `pages >= 2` per 3-unit batch with write-batch's no-`inject` shape, so shared render S alone must exceed 27871. S < ~26 K fails.
3. `repair cuts batches` (`:317-337`): 5 items ~58 K payload each. 3-then-2 split holds iff `55942 < S < 111884`. S < ~56 K -> 4+1; S > ~112 K -> 2-then-3.
4. `repair refuses a singleton oversize unit` (`:339-355`): refuses iff `S > ~55850`. Same boundary as (3) on the low side; if write-batch's shared context shrinks below ~56 K this test also passes falsely (the singleton fits). It is not named in the brief's stale line list but has the identical failure mechanism and shares the repaired helper. Moving it costs the same swap, so I recommend moving it and flag it for rebuttal/synthesis.

## Fixture skill pair (shape mirrors write-batch)

Source tree under `.claude/hooks/tests/fixtures/size-fit/`, installed into `<copy>/.claude/skills/`:

- `test-size-fit-batch/SKILL.md`: write-batch frontmatter shape - `context: fork`, `argument-kind: handoff`, `model: claude-sonnet-5-5`/`effort: high` (must match a `batch-slot-pool.json` group or `workerPoolCapacity` fails `unknown-batch-worker`), `batch.parent: test-size-fit-parent`, `batch.libraries` pointing at the parent pad, `batch.units: { service-page: units/service-page }`, `batch.repairs: { violations: targeted/violations }`, `batch.reads` identical to write-batch (`create: [spec_path]`, `review/repair: [spec_path, path]`). No `inject` - that is the write-batch property under test. Body = exactly 10 `!`...inject-context...--page 1..10` lines (buildSlotRender requires exactly `EXPECTED_WORKER_PAGE_LINES` ascending) plus fixed prose.
- `test-size-fit-parent/SKILL.md` + `subroutines/units/service-page.md` + `subroutines/targeted/violations.md` + `libraries/size-pad.md`. Minimal frontmatter; no `kit`, no `docs`, no `context_loading.always` needed for the size cases (keep `context_loading` absent and use the `libraries.required` fallback or `batch.libraries`, matching write-batch's resolution path).
- `libraries/size-pad.md`: fixed-length prose wrapped at ~60-char lines (a single over-page line would trip `line-over-page` instead), sized so shared render S ~= 80 K. S must satisfy `55942 < S < 111884`; 80 K sits mid-window so all four equations hold with the existing item sizes (eq >= 2 pages trivially, repair 3+2, singleton ~222 K + 80 K > 280 K refuses, slot window = body size). Header comment states the target S and the constraint range - that is the design's "fixture states the size it needs" line.

`test-` prefix keeps the worker inside `isTamdomaSkill` (registry `argument-kind: handoff` for the slot's rule.run path is on `meta-batch-slot-1`, which the copy carries unchanged).

## Copy mechanics (the load-bearing decisions)

1. Copy the whole `.claude/` tree with `fs.cpSync` (~43 MB, < 2 s per test file). Not a selective copy: the spawned `batch-lane.ts` transitively imports `hooks/validation/*`, `hooks/infrastructure/*`, `check-batch-reads`, `repairs-envelope`, and `workflow/orchestrator.md` is `detectRepoRoot`'s anchor file. A partial copy couples the test to the import graph and breaks silently when imports move. Cheaper is not simpler here.
2. `git init` in the copy root is mandatory for the batch-size-fit cases: `batch-lane.ts:36` and `check-batch-reads.ts` resolve `REPO` via `git rev-parse --show-toplevel` from spawn cwd. Without it, rev-parse escapes to the worktree root, every `absPath`/`workerPoolCapacity`/`loadReadsByMode` lookup hits the real tree, and the fixture worker is invisible. Precedent lesson (2026-09-30, git-fixture-temp-parent) is the inverse failure; here we need the copy to be its own toplevel.
3. Copy root under `.temp/size-fit/<case>`: worktree-ignored, and `js-yaml` resolves through ancestor `node_modules`. Placing it in `os.tmpdir()` would also work but relies on bun auto-install cache and gains nothing.
4. Per-test data under `<copy>/.temp/`: `batch-lane` `absPath` prepends the copy `REPO` to any non-`REPO`-prefixed path, so fixture manifests/specs/log dirs must be addressed `copyRoot`-relative. `rootRef` targets `.temp/` which is in `REPO_ROOT_MARKERS`, so `resolveRepoPathWithOps` maps it into the copy.
5. slot-render-fit repairs by importing the copied modules (`await import(copyPath)`): `context-build`, `context-pages`, `paths`, `hook-state`, `normalize`, `handoff-schema` rule - all from the copy so module state (`hook-state` file, paths env) is one consistent set. Keep `setTestSpecRoot` pointed at the per-test mkdtemp spec root as today. Optionally pin `CLAUDE_PROJECT_DIR=<copy>` + `resetRepoRootCache()` on the copy's repo-paths so `skill-registry`/`detectRepoRoot` see the copied tree (belt: the current direct-mode path passes without it, since `buildSeesProjectDir(undefined)` returns true and manifest lookups skip `mode: direct`; recommend setting it anyway so fixture `manifest:`/`inputs:` lookups can never fall back to the real tree).
6. `run()` gains a `cwd` param; `runFit`/`runCreate`/repair spawn `bun <copy>/.claude/skills/_shared/scripts/batch-lane.ts` with `cwd: copyRoot`. `--render` page probes spawn the copy's `inject-context.ts` the same way.
7. `emitHandoffs`/`fitSlot` stage handoffs in `os.tmpdir()` already - absolute paths under tmpdir resolve verbatim through `resolveRepoPathWithOps`, no change needed.

## Test edits

- New shared helper (either `tests/harness/size-fit-copy.ts` or local to each file; synthesis picks): `makeSizeFitCopy(): { copyRoot, cleanup }` doing cpSync + `git init -q` + fixture install + `CLAUDE_PROJECT_DIR` pin.
- `slot-render-fit.test.ts`: replace all real-tree imports with dynamic imports from the copy; `worker = 'test-size-fit-batch'`. Keep the loop structure and `2000` bound; with S ~= 80 K the crossing lands ~1900 items - bump the bound to ~2600 or compute it, since the fixture makes `n` deterministic: `n > (279580 - S - const)/item_size`. Better: assert the crossing happens, not the bound.
- `batch-size-fit.test.ts`: the eq test, both repair tests, and (recommended) the singleton-oversize test switch `write-batch` -> `test-size-fit-batch` and root their fixture writes under the copy. Untouched: the WORKER_UNITS sized-pool loop (proves real workers emit pages, no size threshold), design-variant cases, fat-worker, line-over-page, runtime-data, batch-type scoping. `workerUnits()` stays real-tree (it must read shipped frontmatter).
- Test count does not shrink: same `test()` count, fixture cases added inside the moved tests if desired.

## Risks

- R1: `git init` under `.temp/` - contained (ignored dir); `rev-parse` in the copy returns the copy root. No commit needed.
- R2: Spawned `bun <copy>/batch-lane.ts` needs `js-yaml` - guaranteed by `.temp/` placement under the worktree (ancestor `node_modules`); if selftest runs without `bun install` it already fails today, no new requirement.
- R3: Copied-module/env drift (`CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, repo-paths cache) splitting state between real and copied trees. Mitigated by importing everything from the copy in the slot test and pinning env per test; `resetRepoRootCache` exists for exactly this.
- R4: `emitHandoffs` `laneCheck`/`activeWorkspace` resolves under the preload spec root, same as today - inherited behavior, verified once in implementation.
- R5: Moving the singleton test (`:339`) widens scope one case beyond the brief's literal list. Justification: same mechanism, same helper; leaving it means a valid rewrite still breaks the suite - the defect the leaf exists to remove. Flagged for B.

## Simpler alternative considered

Patch the tests to call `fitSlot`/`buildSlotRender` against a synthetic handoff without any skill copy - rejected: `fitSlot` resolves the worker SKILL.md under the module's own `root`, so the fixture skill must live inside a `.claude/skills/` tree the builder anchors to; there is no injection point short of a copied tree or a root parameter (design forecloses touching `context-build`'s root). Padding write-batch's *usage* (bigger spec files) fails because write-batch has no `inject` - render size ignores unit file content. The copy is the minimal mechanism that exercises the real render/fit/repair path unchanged.

## Acceptance evidence

1. `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts` and `bun test --isolate ./.claude/hooks/tests/batch-size-fit.test.ts` pass on current code (new fixture cases included; total test count >= base).
2. Counterexample (scratch only): shorten `write-batch`/`write-content`/`humanizer-contract` text on a copy of the base tests - old tests fail, repaired tests pass unchanged. Record the shortened bytes and the crossing `n` shift in the implementation report.
3. Named breaks: (a) raise `PAGE_COUNT` locally -> block message never fires; (b) reorder repair items so split emits 2-then-3 -> assertion fails. Run on scratch, record, revert.
4. `bun run hooks:selftest` green; `context-paging-walk.test.ts` untouched (real-fit coverage per design, fixture batch case at its `:293`).
5. No production edits: `git status` shows only the two test files, the fixture tree, optionally one harness helper.
