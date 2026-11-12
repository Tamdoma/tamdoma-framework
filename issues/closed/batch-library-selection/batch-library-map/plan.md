# Plan: batch-library-map

Batch workers take libraries from the parent's `context_loading` (always, then each
selected subroutine's entry, deduplicated in first-met order). The `batch.libraries`
key is deleted everywhere. Tests committed at `cd561bfbd4` (leaf branch, red for the
missing behavior at that commit); this plan is the only pass artifact.

## Decisions

- D1. `buildContext` library selection in `.claude/skills/_shared/scripts/context-build.ts`:
  for a batch run whose parent has `context_loading`, the list is `always.libraries`
  then, when `selected` is non-empty, `cl.targets.subroutines[s].libraries` for each
  `s` in `selected`; when `selected` is empty, nothing after the always set (never
  `targets.full`). The existing `new Set` dedup keeps first-met order. Non-batch and
  no-`context_loading` parents unchanged.
- D2. `batch.libraries` disappears from the `Frontmatter` type's `batch` field in the
  same file, from `replay-injection.sh`'s inline copy (same expression, same rule),
  and from every SKILL.md declaring it. No replacement key; the builder ignores
  unknown keys as today.
- D3. `replay-injection.sh` exit trap removes `$INJECTED.list` along with `$INJECTED`
  and `$DECLARED`: `trap 'rm -f "$INJECTED" "$DECLARED" "$INJECTED.list"' EXIT`.
- D4. `dev-build-astro/SKILL.md` frontmatter: `libraries.required` gains
  `../_shared/libraries/html-artifact-fidelity.md` (with a purpose line);
  `phases/page-assembly`, `targeted/failing-checks`, `targeted/rendered-review` get
  the eight files beyond `always` in today's order:
  `content-collections-guide, content-separation-patterns, islands-patterns,
  mockup-to-components-guide, seo-structured-data, schema-graph-rendering,
  prohibitions, ../_shared/libraries/html-artifact-fidelity.md`;
  `phases/content-extraction` and `targeted/missing-fields` get
  `libraries/content-separation-patterns.md`. All other entries, `always`,
  `targets.full` unchanged.
- D5. No check compares two lists and nothing refuses a leftover `batch.libraries`
  key (signposts direction, design decision 3).
- D6. Coverage file regenerated via `bun .claude/hooks/tests/scan-context-loading.ts`
  (no flag writes the file); `--check` is the proof command.
- D7. Deliberate-break verification after product edits: temporarily restore the
  `batch ? (batch.libraries ?? [])` branch in `buildContext`, confirm the criterion-4
  test turns red (universal renders the six packs), then discard the edit before any
  product commit. Proof guidance, not part of the criteria.
- D8. Report figures: library-file bytes = `stat -c%s` sum of the selected library
  files only (no headers, separators, fingerprints). Worktree is LF-clean; the
  design's 84,229/33,040/54,340 were measured on a checkout whose
  `html-artifact-fidelity.md` carried CRLF (HEAD blob is 5,095 = LF). Use this
  worktree's numbers: see criterion 10.

## Read-first paths

- `.claude/skills/_shared/scripts/context-build.ts` — `Frontmatter`, `buildContext`,
  `libraryList` expression (~line 290), `buildSlotRender`.
- `.claude/skills/_shared/scripts/replay-injection.sh` — inline `libs` copy, trap.
- `.claude/skills/dev-build-astro/SKILL.md` — `libraries.required` (~line 155),
  `context_loading` (~line 188).
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `fitSlot`, `probeFit`,
  reason mapping (`handoff-over-limit batch=shared`, `unit-over-limit`).
- `.claude/skills/_shared/scripts/batch-lane.ts` — `emitHandoffs` stage/publish.
- `.claude/hooks/tests/batch-size-fit.test.ts`, `context-paging-walk.test.ts`,
  `batch-library-map.test.ts` — leaf's own tests and moved cases.
- `.claude/hooks/tests/scan-context-loading.ts` + `context-loading-coverage.md`.
- Recorded handoffs: `.claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json`,
  `.claude/hooks/tests/fixtures/writer-proof/recordings/extract/handoff.json`.
- Base renders for criterion 3, saved this pass at worktree HEAD `8f33da9f14`:
  `implementation/base-render-assemble.txt` (150,237 bytes, nine sections),
  `implementation/base-render-extract.txt` (80,263 bytes, two sections).
  Reproduce with `bun .claude/skills/_shared/scripts/inject-context.ts --render
  meta-batch-slot-1 <handoff>` before any product edit.
- Learnings consulted: `learnings/LESSONS.md` — none applies (no recording, env pin,
  stash or glob mechanisms touched).

## Interfaces

- Render (whole slot, no pager): `bun .claude/skills/_shared/scripts/inject-context.ts
  --render meta-batch-slot-1 <handoff.json>` at repo root.
- In-process render: `buildSlotRender('meta-batch-slot-1', <handoff abs path>)` returns
  `BuildResult`; `## Library: <path>` headers enumerate the printed files.
- Map scan: `bun .claude/hooks/tests/scan-context-loading.ts [--check]` — plain run
  writes `context-loading-coverage.md`, `--check` diffs without writing.
- `deriveUnitMode` (check-batch-reads.ts): repair = `repair` field present.
- `REPAIR_OWNERS`: only `missing_fields`, `component`, `design` gate writes;
  `failing_checks`/`rendered_review`/`site_annotations` need no owner entry.
- Commit rule: every commit touching a `src/test-files.ts`-matched path (any `test/`,
  `tests/`, `fixtures/` path) carries `Test-Change: <exact path> <source and reason>`.

## File / criterion checklist, grouped into waves

### Wave 1 (tests — done this pass, committed `cd561bfbd4`)

- U1: `.claude/hooks/tests/batch-library-map.test.ts` (new; criteria 1-7 render proofs,
  6-shape scan, 7-replay), `batch-size-fit.test.ts` (fat worker moved to always set +
  new subroutine-entry refusal), `context-paging-walk.test.ts` (walk and type drop the
  batch line), `slot-render.test.ts`, `step-commit.test.ts`, `batch-scripts.test.ts`,
  `handoff-fit.test.ts` (synthetic `libraries: []` dropped),
  `fixtures/size-fit/size-fit-batch/SKILL.md` (key removed),
  `fixtures/size-fit/size-fit-parent/SKILL.md` (pad declared on `always`, prose).

### Wave 2 (product — up to 3 units, disjoint paths, may run in parallel)

- U2: `context-build.ts` (D1, D2 type), `replay-injection.sh` (D2, D3),
  `dev-build-astro/SKILL.md` (D4), `context-loading-coverage.md` (D6). Shared test
  resource: none. Catches D1 red tests for criteria 2/4/5 untyped and D6's scan.
- U3: worker SKILL.md deletions — `dev-assemble-batch`, `dev-extract-batch`,
  `test-check-batch`, `test-schema-batch`, `test-meta-tag-batch`,
  `arch-template-build-batch` (list entries), `design-compose-batch`,
  `design-variant-batch`, `test-rendered-satellite-batch` (empty `libraries: []`).
  Shared test resource: none; turns criterion 6's scan green.
- U4: verification + report — base/after render compare (criterion 3), criterion-10
  byte table, deliberate break (D7), full planned test run. Depends on U2 and U3.

## Verification (criterion -> proof)

- C1 (selection, order, dedupe, both subroutines, mixed types): kept test
  `batch-library-map.test.ts` tests 1, 3, 4 —
  `bun test ./.claude/hooks/tests/batch-library-map.test.ts`. Size: seconds.
  Rerun: any edit to `context-build.ts`, the dev-build-astro map, or worker maps.
  Condition trace: the decision can reachably break "always first" (order of the
  array — covered by toEqual order), "selected only for batch" (non-batch branch is
  a separate ternary operand, unreachable), "each file once" (Set dedupe covered by
  the typed site_annotations case where page-assembly and apply-site-annotations
  share 3 files — without dedupe it prints 12), "both count" (typed repair selects
  9 vs untyped's 4; Subroutine headers also asserted), "order first met" (fidelity
  must be last).
- C2 (empty items -> always only): same file, test 2; probes `buildSlotRender` with
  `items: []`. Red at base (prints the batch list). Condition trace: `selected` is
  empty only when `work.items` is empty — the only branch that must not fall to
  `targets.full`; the test fails on that violation at base.
- C3 (byte-identical renders): base renders saved at `implementation/base-render-*.txt`.
  Proof command, one invocation per handoff in the implementation report:
  `bun .claude/skills/_shared/scripts/inject-context.ts --render meta-batch-slot-1
  .claude/hooks/tests/fixtures/schema-spine/recordings/worker/handoff.json | cmp -
  <abs path>/implementation/base-render-assemble.txt` and the same for
  `writer-proof/recordings/extract/handoff.json`. Kept test 1 asserts the fixed
  independent expected result (nine and two `## Library:` sections in order).
  Size: seconds. Rerun: only if a product edit lands after the compare.
- C4 (check kinds): kept test 4 — universal and quality-criteria render `[]`,
  category-rules renders the six packs, a mixed batch renders them once. Red at base
  for universal/quality-criteria/mixed; category-rules green (base printed the same
  packs via the worker list). Deliberate break per D7 makes universal red.
- C5 (repair kinds): kept test 3 — `failing_checks` and `rendered_review` render the
  nine; `site_annotations` renders nine typed and `always + 3` untyped;
  `missing_fields` renders two both ways with both Subroutine headers. Red at base
  for the untyped case.
- C6 (no declaration or reader): kept test `no batch.libraries...` — YAML-shape parse
  of every SKILL.md under `.claude`, text-shape regex for `batch:` blocks containing
  a `libraries:` key, and the literal `batch?.libraries`/`batch.libraries` string
  across `.claude` sources (self excluded). Red at base on the nine workers plus
  builder/replay readers. Same `bun test` command. Rerun: any deletion landed.
- C7 (replay MATCH, no leftovers): kept test — `bash .claude/skills/_shared/scripts/
  replay-injection.sh <handoff>` under a private TMPDIR for the two recorded handoffs
  and a written `test-check-batch`/`universal` handoff; asserts `MATCH` and an empty
  TMPDIR. MATCH holds at base (both sides read the same key); the leftover assertion
  is red at base (`$INJECTED.list` survives).
- C8 (oversized library refusal + stage cleanup): kept tests in
  `batch-size-fit.test.ts` — existing `handoff-over-limit batch=shared` case (fat
  library now on `context_loading.always`, still green at base) and new
  `unit-over-limit unit=u1` case (fat library on `targets.subroutines.page`,
  private TMPDIR asserts no `batch-fit-*`/`batch-lane-*` leftovers, no handoff
  emitted). New case red at base: subroutine entries are not read today, so create
  succeeds and the refusal never happens.
  Command: `bun test ./.claude/hooks/tests/batch-size-fit.test.ts`. Size: ~20 s.
- C9 (map check green, committed coverage equal): command exists at AKROGON_BASE —
  `bun .claude/hooks/tests/scan-context-loading.ts --check`, green at base (P3);
  must stay green after D4's edits (coverage regenerates via the no-flag run).
  Size: seconds. Rerun: any dev-build-astro frontmatter edit.
- C10 (byte figures): implementation report table, computed with
  `stat -c%s` summed via awk over the selected library files. Worktree figures:
  assemble 84,102 (design's 84,229 counted a CRLF checkout; HEAD blob of the
  fidelity library is 5,095, 127 bytes less), extract 35,793, each check kind
  32,535, untyped site-annotations 54,340. Expected after: assemble 84,102,
  extract 35,793, universal 0, quality-criteria 0, category-rules 32,535,
  typed site-annotations 84,102, untyped 54,340. No token figure.

## Red records (this pass, `check blm-tests-base`, log at
`implementation/check-blm-tests-base-1794417455888-1062089.log`)

- test 2 red: empty `dev-assemble-batch` printed the eight `batch.libraries` files
  (`Received + 8`).
- test 3 red: untyped `site_annotations` printed 9 instead of 4 (`Received + 5`).
- test 4 red: `universal`/`quality-criteria`/mixed printed the six packs
  (`Expected 0 / Received 6` and `Expected 6 / Received 12` style diffs).
- test 6 red: shape scan listed the nine worker SKILL.md files; literal scan listed
  `context-build.ts` and `replay-injection.sh`.
- test 7 red: `MATCH` printed for all three handoffs; one leftover per run:
  `tmp.XXXX.list`.
- test 8 new case red: create exited 0 (subroutine-entry libraries not loaded) where
  `unit-over-limit` was required; fat always case stayed green.
- Green at base by design (preservation): tests 1, 3's typed/failing_checks/
  rendered_review/missing_fields sub-cases, 4's category-rules, 8's always case.
  Per the design's criterion-4 note, a deliberate break verification is planned at
  D7, not at synthesis.

## Docs affected

- `.claude/hooks/tests/context-loading-coverage.md`: regenerated (D6).
- `fixtures/size-fit/size-fit-parent/SKILL.md` prose: updated in U1.
- No agent or human doc otherwise affected: one line.

## Notes and limits

- The design's criterion-10 figures (84,229/33,040) match a checkout holding an
  uncommitted CRLF `html-artifact-fidelity.md` and a rules dir including `admin.md`;
  the worktree LF tree yields 84,102/32,535. Values above bind this worktree.
- `write-satellite-batch`'s parent lacks `context_loading`; the
  `libraries.required`-whole branch is unchanged and needs no test.
- `design-compose-batch`'s `build/*` subroutines have no map entries; missing entry
  means no libraries — already the builder's semantics, unchanged.
- No env names, grants, paid calls or credentials; `akrogon status` showed no
  `Missing:` lines.
- Held disagreement (design, fork Q4): renders prove which text a check worker
  receives, not that it judges as before. Stated, preserved, not worked around.
