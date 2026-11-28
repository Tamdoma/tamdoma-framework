# Plan: gallery-any-trade

Seed #838: `comp-section-client-gallery` required for every PLB/SAB site with a SERVICE page (industry irrelevant, including absent); `comp-section-service-area-grid` keeps the four-trade gate. The gallery feed is `images[]`; `mediaSource` is deleted everywhere it is read.

Baselines (all green at HEAD 29664536f5):

- `bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` — 5/5 PASS.
- `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` — 19/19 PASS.

Grounding gap: no `grounding.index` file exists in this repo; grounded directly in the named surfaces plus `learnings/LESSONS.md`. No env vars required (`akrogon status`: `env_names: []`, no `Missing:` lines). No sibling leaf owns any surface here (composer-picks-photos and family-image-prose designs name this leaf as the owner of the gallery trigger and `mediaSource` removal). Paid operations: none (`unpaid` per design). Committed recordings mentioning `mediaSource` under `.claude/hooks/tests/fixtures/` stay untouched (design B G2).

## Decisions

- **D1 — "Any" marks a row with no industry trigger.** The `comp-section-client-gallery` row's Industry Trigger cell becomes `Any` (the e-commerce table above already uses `Any ...` for rows that match everything). The `comp-section-service-area-grid` cell stays `plumbing|hvac|electrical|roofing`. Contracts preamble and Classifier rules rewritten: `industry` is read only by rows whose Industry Trigger is not `Any`.
- **D2 — Industry evaluation is per-row.** In `verify-local-business-coverage.ts`, `rowIsSatisfied` keeps the scope check (`localBusinessScopes` + `triggerContains(row.businessScopeTrigger, businessScope)`) and the SERVICE pageType check, but reads `industry` only when `row.industryTrigger !== "Any"`. `localBusinessIndustries` (the hard-coded four-trade `Set`) is deleted — the table trigger already gates the grid row exactly (`triggerContains` compares full tokens; dropping the duplicate set follows the chart's one-home-per-fact signpost 1a).
- **D3 — `Handoff.inputs.industry` becomes `industry?: string`.** The only read sites are the `localBusinessIndustries`/`triggerContains` pair removed by D2. New guard order inside the non-Any branch: `typeof industry === "string" && triggerContains(row.industryTrigger, industry.toLowerCase())`.
- **D4 — `negativeIds` derives from expected emptiness, not name position.** `runFixture` returns `negative: expected.required_component_ids.length === 0` on `FixtureResult`; the aggregate case filters on that flag. The current `name !== "plb-plumbing-positive"` filter would treat the two new positive fixtures as negatives.
- **D5 — Cleaning fixture is renamed, not kept under a stale name.** `plb-cleaning-negative-industry/` becomes `plb-cleaning-positive-gallery/` (industry: cleaning, SERVICE page, expected `["comp-section-client-gallery"]`). The name-based negative filter is gone under D4, so the rename cannot hide a negative.
- **D6 — `positive-local-business` fixture feeds the gallery with `images[]`.** Two entries `{slot, media_path}` under `/public/images/`; `mediaManifests` block deleted; `canonicalLinks`, `unitSpecBlocks`, `productionVariants` unchanged (they feed the service-area-grid section, which stays).
- **D7 — `mediaSource` removal is total across the nine named live surfaces.** In `verify-canonical-section-coherence-fixtures.js`: `validatePathSafety` loses its whole reason to exist (it scanned only `section.mediaSource.manifest_path` values) — the function and its call are deleted; the client-gallery `mediaSource` conditional in `validateCanonicalCoherence` is deleted; the fixture list drops `media-empty-negative` and the three `unsafe-manifest-*`; fixture JSON `mediaManifests` keys are removed where they remain. In `composition-validator.md`: `mediaSource.manifest_path` removed from the Gate 3 scan list and its `/.spec/` bullet; Gate 4 item 10 deleted (renumber or leave gap per file convention); Gate 9 item 1 deleted and remaining items renumbered. In `composition-slot-audit.md`: `or mediaSource.manifest_path` removed from the path-safety finding (media_path rules untouched). In `design-create-compositions/kit/contracts.md`: the `mediaSource` optional-field bullet deleted; `and mediaSource.manifest_path values` removed from validation rule 4; `mediaSource is media-assignment metadata and` removed from rule 13, leaving `propsSource is a prop authority; it does not count as a content authority`. In `_shared/schemas/section-shape-contract.ts` and `.md`: the `client-gallery` `allows_absent_when` text reads "absent when the pool holds no client photo" (fields/component_props unchanged — `images` remains a legal prop, which is the new feed). In `client-gallery.md`: rewrite Purpose/Verifiers/Composition Example/Migration Note for an `images[]` feed (photos land in `images[].media_path`, `/public/` or `/.spec/` paths, Gate 3 path safety unchanged; the two manifest-specific bullets and the manifest example field are deleted).
- **D8 — Compositions aggregation test keeps its two-broken-fixtures contract.** `aggregation.test.ts` swaps its second seed target from `media-empty-negative` to `framing-literal-negative` (both expectedHalt mutations). `coverage-runner-aggregation.test.ts` needs no edit: it seeds by fixture name on untouched fixtures.
- **D9 — Step 2.6c preconditions split per section.** `extract-unit-specs.md` Step 2.6c becomes: `client-gallery` framing when `business.type` is `PLB` or `SAB` AND the IA carries a page with pageType `SERVICE`; `service-area-grid` named-prop block when those two hold AND project industry is `plumbing|hvac|electrical|roofing`. The `industry` list no longer gates the gallery sentence. Same split lands in `gap-analysis.md` Step 3.7 (row evaluation is per row; the four-trade exit applies to the grid row only), its frontmatter descriptions, and `design-create-components/SKILL.md` frontmatter `industry`/`business_scope` descriptions.

Interfaces: no new exported API. Touched internals: `ContractRow` unchanged; `Handoff.inputs.industry` (D3); `FixtureResult.negative` (D4); `runFixture` name union and call list (+2 fixtures, ±1 rename).

## Units — wave 1 (all three; disjoint paths, no shared fixture, no ordering)

| Unit | Owns | Land order inside unit |
|---|---|---|
| U1 coverage trigger | `design-create-components/scripts/verify-local-business-coverage.ts`, `design-create-components/kit/contracts.md`, `design-create-components/kit/fixtures/local-business-coverage/` (all dirs + README), `design-create-components/SKILL.md`, `design-create-components/subroutines/analysis/gap-analysis.md` | T0 test commit → P1 product commit |
| U2 mediaSource removal | `design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js`, `design-create-compositions/kit/fixtures/canonical-section-coherence/` (5 changed + 4 deleted JSON), `design-create-compositions/test/aggregation.test.ts`, `design-create-compositions/kit/contracts.md`, `design-create-compositions/subroutines/finalize/composition-validator.md`, `design-create-components/libraries/canonical-sections/client-gallery.md`, `_shared/schemas/section-shape-contract.{md,ts}` | T1 test commit → P2 product commit |
| U3 writer precondition | `write-content/subroutines/prep/extract-unit-specs.md` | single commit with U-step's product work |

Commit plan (each unit may fold its own):

- T0: `plb-pest-control-positive/`, `plb-no-industry-positive/` fixtures; rename `plb-cleaning-negative-industry` → `plb-cleaning-positive-gallery` with expected `["comp-section-client-gallery"]`; register the three names in `runFixture`'s union + call list; `FixtureResult.negative` + D4 filter; fixture README updated. Trailer `Test-Change:` per touched fixture/test path.
- T1: `positive-local-business` `images[]` conversion; `aggregation.test.ts` second seed rename. Trailer `Test-Change:`.
- P1 (product): D2+D3 in the verifier; `kit/contracts.md` gallery cell `Any` + preamble rewrite; `SKILL.md` frontmatter; `gap-analysis.md` Step 3.7 + frontmatter. Green `test:local-business-coverage`.
- P2 (product): D7 deletions across the nine surfaces; the four fixture files deleted. Green `test:canonical-section-coherence`, `contracts:verify`.
- U3 commit: D9 step split (one file; may ride inside the U1 product commit since both edit the same contract meaning — assigned to U3 for ownership clarity).

## Criterion proofs

### C1 — Gallery required for off-list trade and no-industry; grid keeps four trades

- Boundary: `rowIsSatisfied` + fixture registry in `verify-local-business-coverage.ts`; state before = fixtures + contracts rows; after = required_component_ids per fixture.
- Failure caught: the #838 defect — pest-control/cleaning/no-industry sites silently get no gallery, or the grid leaks to non-trades.
- Command: `bun run test:local-business-coverage` (`bun .claude/skills/design-create-components/scripts/verify-local-business-coverage.ts && bun test --isolate ./.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts`). Size: seconds. Rerun trigger: any diff to the verifier, `kit/contracts.md`, or the fixture tree.
- Red at planning (temporary fixture + registry edits, reverted): `check coverage-fixtures-red: 1 .../check-coverage-fixtures-red-1795493312878-2289343.log` — `FAIL plb-pest-control-positive` and `FAIL plb-cleaning-negative-industry` (expected `["comp-section-client-gallery"]`, actual `[]`), `FAIL plb-no-industry-positive` (`undefined is not an object (evaluating 'handoff.inputs.industry.toLowerCase')`).
- Checked conditions (decision → case or trace):
  - Gallery fires for an off-list industry → D2, case `plb-pest-control-positive` (red recorded above).
  - Gallery fires with no `industry` key → D3+D2, case `plb-no-industry-positive` (red recorded above; also proves the `.toLowerCase()` trace B X4).
  - Grid does NOT fire for off-list industry → D2 `triggerContains` on the grid row, case `plb-cleaning-positive-gallery` expected `[gallery]` only; additionally the aggregate `negativeIds` case covers `b2b-negative-scope` and `plb-plumbing-negative-no-detail` (D4 derivation).
  - Grid does NOT fire with absent industry → traced: non-Any branch requires `typeof industry === "string"`; absent yields false; also `plb-no-industry-positive` expects gallery only.
  - B2B scope still blocks both rows → traced: scope check precedes industry in `rowIsSatisfied` and is unchanged; case `b2b-negative-scope` stays expected `[]`.
  - No SERVICE page still blocks both rows → `plb-plumbing-negative-no-detail`, expected `[]`.

### C2 — Step 2.6c tells the writer to frame the gallery for every PLB/SAB site

- Model-choice reading (per standing design): the step text is prose read by the reviewing seat at `write-content/subroutines/prep/extract-unit-specs.md` § Step 2.6c. Record: D9 split lands it. Kept function checks: none executable (prose instruction). What stays unproven: that a real writer run emits the block — no recording or live run is replayed; the seat reads the step text.
- Command: none (reviewing seat reads the file). Size: seconds. Rerun: when the step or the contracts table changes.

### C3 — No live contract/validator/schema/fixture reads `mediaSource`; `images[]` gallery passes

- Boundary: the nine live surfaces + `test/aggregation.test.ts`; before = `mediaSource` present, after = absent and ignored.
- Failure caught: dead manifest field drifting back in, or a validation path that still keys on it.
- Commands: `node .claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` (part of `test:canonical-section-coherence`) and `bun run contracts:verify`. Sizes: seconds each. Rerun trigger: any diff to the coherence runner, its fixtures, composition contracts, or validator docs.
- Red at planning (temporary `mediaSource` marker on the converted fixture, reverted): `check coherence-mediasource-red: 1 .../check-coherence-mediasource-red-1795493315651-2295758.log` — `FAIL positive-local-business ... got PATH_SAFETY: marker-deleted`, proving the scan is what reads the key and its removal is observable. Post-change green observed: `PASS positive-local-business` on the `images[]` form.
- Checked conditions (decision → case or trace):
  - A `mediaSource` key present post-change is inert → D7, traced: all read sites deleted in one commit; the marker run above shows the current read path and its deletion surface (scan + empty-manifest conditional + contract bullet are one surface family).
  - The runner never reads a deleted fixture → D8+D7, traced: both references to `media-empty-negative`/`unsafe-manifest-*` (runner list, aggregation seed) removed in the same commit; a stale reference is a `readJson` ENOENT FAIL.
  - `images[]` gallery validates → D6 fixture + runner green (observed post-conversion).
  - `allows_absent_when` text parity `.ts`/`.md` → D7 same-commit edit; traced: `loadSectionShapeContract` reads only `required_fields`/`fields`/`field_roles` from the `.ts`, so the text is doc-only and no runtime guard exists — parity checked by review of the one diff.

## Docs affected (one line each)

- `.claude/skills/design-create-components/kit/contracts.md` — gallery Industry Trigger cell `Any`; Local-Business preamble/Classifier rules rewritten per-row.
- `.claude/skills/design-create-components/SKILL.md` — `business_scope`/`industry` frontmatter descriptions (industry gates the grid only).
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — Step 3.7 preconditions + frontmatter descriptions.
- `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md` — feed described as `images[]`, manifest text removed.
- `.claude/skills/design-create-components/kit/fixtures/local-business-coverage/README.md` — fixture list/behavior.
- `.claude/skills/design-create-compositions/kit/contracts.md` — `mediaSource` bullet and mentions removed.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 3 scan list, Gate 4 item 10, Gate 9 item 1 removed.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — `mediaSource.manifest_path` removed from path-safety finding.
- `.claude/skills/_shared/schemas/section-shape-contract.md` and `.ts` — `client-gallery` `allows_absent_when` text.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Step 2.6c precondition split.
- Human docs: none affected.

## Implementation notes

- Locked-means check: the design text says the `industry` input text in `design-create-components/SKILL.md` changes — the live `industry` key also appears in `gap-analysis.md` frontmatter and its Input table; the brief's own list names Step 3.7, so both industry texts in that file are treated as the same surface family and changed together.
- `akrogon run-check` log lines cited verbatim above are kept under `implementation/`; probe artifacts removed.
- 2026-11-24 Check repair aligns the component subroutine descriptions and agent quick reference with the brief's per-row gallery trigger, and aligns the composition quick reference and custom-page assignment step with the brief's `images[]` gallery feed.
