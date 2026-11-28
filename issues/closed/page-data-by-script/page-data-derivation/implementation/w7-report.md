# w7 report — check.fix U7: extractor orchestration repair

Worker sa-7 (Gimli). Worktree `page-data-derivation-u7`, lane head `a87ef4c71a`.

## Commit
`44be2b0109` — fix(page-data): any-misfit write exit, applied N:1 slices, located shown errors
15 files: 1 source file, 4 fixture edits, 2 new fixtures (9 new files). `Test-Change:` trailer per fixture path.

## Findings repaired

### R1 (B/F1) — write mode exits non-zero on any member misfit
`extract-template-family.ts:750`: `if (failures > 0) process.exit(1)` replaces the all-members-failed rule. Per-member diagnostics and clean-member writes unchanged; the empty member set stays a no-op exit 0; `--check` semantics unchanged. New fixture `fail-partial-write` (plumbing clean + electrical ORPHAN_CONTENT) locks it: `PAGE_DATA_MISFIT ORPHAN_CONTENT electrical` + `EXTRACTED services/plumbing`, exit 1, plumbing.json written, no electrical.json.

### R2 (B/F10) — N:1 slices applied to claims
`SliceUnit` dropped; `resolveSharedSourceSlices` now returns the matched `WriterUnit` per (section, source) (`extract-template-family.ts:313-348`). New `sliceRefTargets` (`:354`) computes a slice as the matched H3 plus every unit whose container chain reaches it; new `effectiveBindingProps` (`:373`) rewrites a sliced consumer's whole-source (`<source>`, no `#frag`) binding refs to the slice's heading fragments before `deriveBoundEntry`/`shownErrors` see them. Explicit `<source>#<frag>` refs pass verbatim — `resolveRefTargets` already bounds those, and `pass-template-shared-source-slices` (fragment refs incl. an out-of-slice `@heading`) stays green proving that path. `deriveCtx.sectionById` keeps the full inventory; claim inputs change, no derive.ts signature change needed. New fixture `pass-template-shared-source-whole-source`: both consumers bind whole-source `intro` refs, `props.eyebrow` matches split them — `N1_SOURCE_SLICED: plumbing/intro: 2 consumers`, exit 0, `service-body.items` = [First Topic, Repairs], `intro-again.items` = [Second Topic].

### R3 (B/F7) — binding image literals ignored
`effectiveBindingProps` drops any `binding.props` entry whose key is in `IMAGE_PROP_KEYS` and whose binding is not a ref (`:380`) — same ignore semantics as `section.props` image keys (applyPropsPassthrough `:252`), now at the derive-boundary section copy (`sectionEffective`, `:517`) feeding `deriveBoundEntry`, `shownErrors`, `dualSourceProps`, `applyPropsPassthrough`, and both field-error helpers. `pass-literal-passthrough` composition now also carries `binding.props.images.literal: [{slot:"image",src:"/ignored.jpg"}]`; output unchanged (golden byte-identical, no `images` key, no misfit).

### R4 (A/F2) — PROP_DUAL_SOURCE single report
The extractor-side `ctxReport('PROP_DUAL_SOURCE', ..., markerLine, ...)` at old line ~583 is gone; `deriveBoundEntry`'s report at `inventoryUnits[0].line` (the bound writer text) is the sole emission. `fail-prop-dual-source` now prints exactly one line: `PAGE_DATA_MISFIT PROP_DUAL_SOURCE plumbing service-pages/plumbing.md:8 hero ctaText`. The `dualSource` set still gates `applyPropsPassthrough` and the entry delete.

### R5 (B/F3 half) — SECTION_FIELD_EMPTY carries file:line
`shownErrors` returns now push into `misfits` (`:578`), printing `PAGE_DATA_MISFIT SECTION_FIELD_EMPTY <slug> <file>:<line> <section> shown:<field>` — the format `check-review-edit.ts:332` parses (`PAGE_DATA_MISFIT` regex captures section + detail). The TS2739 at old line 526 is resolved (`skills:typecheck` exit 0). Three fixtures asserting the old `SECTION_FIELD_EMPTY: <slug>/<cid>:shown:<field>` strings updated to the misfit form (hero x2, metadata-as-body). `fieldErrors` entries shed the dead `line`/`file` fields they carried.

## Checks
- `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` — exit 0, 60/60 PASS.
- `bun run test:extract-template-family` — exit 1. Fixture runner fully green; `bun test` 22 pass / 6 fail, all in `buffalo-snapshot.test.ts` (see mismatches). `item-stability.test.ts` 8/8 green inside the alias.
- `bun run hooks:typecheck` — exit 0.
- `bun run skills:typecheck` — exit 0 (extractor callsite TS2739 gone).
- Spot-run 1 (N:1 whole-source write): `N1_SOURCE_SLICED: plumbing/intro: 2 consumers`, `EXTRACTED services/plumbing`, exit 0; each consumer holds only its slice.
- Spot-run 2 (literal-passthrough write): `EXTRACTED services/plumbing`, exit 0; no `images`/`ignored.jpg` in output; diff vs golden clean.
- biome lint on extractor: 10 warnings / 9 infos vs 11/8 baseline — no new diagnostics (pre-existing `valueBlank` unused import untouched).

## Mismatches (owned by other units, not worked around)
- `buffalo-snapshot.test.ts` 6 failures — every one is a locked-expectation gap owned by brief-9 (`buffalo-snapshot.test.ts` + `expected-outcomes.yaml`):
  - check `home`: adds `lancaster|LINK_LED_BODY` + `lancaster|ITEM_NOT_NORMALIZED` (U6's wired gate, correct per D5).
  - check `location`: `youngstown|ITEM_NOT_NORMALIZED` makes exit 1 (same, pre-existing since U6).
  - check `location-sanborn`: adds `gasport|ITEM_NOT_NORMALIZED`.
  - write `home` / `location` / `location-sanborn`: `expect(res.status).toBe(0)` at line ~282 now sees 1 — exactly the R1 behavior brief-9 line 31 tells that unit to expect.
- `requiredSectionFieldErrors`/`propsOnlyFieldErrors` (unbound and props-only branches) still emit the bare `SECTION_FIELD_EMPTY:` channel — deliberate: R5 scopes the misfit merge to `shownErrors` entries, and `check-review-edit.ts:333` consumes that channel.

## Untouched per ownership
derive.ts, item-grammar.ts, writer-units.ts, images.ts, check-review-edit.ts, buffalo-snapshot.test.ts, composition readers, hook tests. `verify-extract-template-family-fixtures.ts` unmodified — no new expected-output mechanism needed.
