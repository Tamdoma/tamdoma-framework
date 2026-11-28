# Brief 1: contract + composition machinery (leaf composition-contract-by-prop, W1 U1)

## 1. Goal

Rewrite the composition contract from one content authority per section to one authority per prop, teach `checkBinding` the projection binding kind, teach the one-geo-surface rule to count projection-bound props, and delete the unit-spec framing route from the composition skill and its verifier machinery. Plan decisions D1-D4, D6 (part), D8 (part). Leaf criteria 1, 2, and the composition half of 4.

## 2. Numbered acceptance criteria

1. `composition-pass.json` (a writer section whose `items` prop binds `{ "projection": "office-towns" }`, in `shown`) passes `check-candidate-bindings.js` exit 0 with no blocking line for it. The pass fixture, dual fixtures and the exact harness are `.claude/hooks/tests/projection-binding.test.ts` (already committed, red).
2. `composition-dual-ref.json` and `composition-dual-literal.json` (`items` carrying `projection` beside `ref` or `literal`) exit 1 with one `binding-invalid` finding naming section consumer ID and prop: the line format is `<page> <consumerId> <rule> <target> <producer>` — here `locations/alden area binding-invalid items design-create-compositions`.
3. `geo-surface-projection-negative.json` (one page holding a `service-area-grid` dataSource section plus a writer section with an `items` projection prop) halts `GEO_SURFACE_MULTIPLE`; `geo-surface-projection-positive.json` (only the projection-bound section) passes. Harness: `.claude/hooks/tests/geo-surface-projection.test.ts` (committed, red).
4. Live text under the composition skill and `.claude/docs` no longer names `propsSource`, `canonical_section_props`, `service-area-framing` (measured by `.claude/hooks/tests/framing-route-removal.test.ts`; it will still report hits in dev-build-astro subroutines, write-content and the apply-change fixture — those belong to other units).
5. `test:composition-rules` and `test:canonical-section-coherence` suites stay green: kept fixtures stripped of the removed keys still pass/refuse as before; video, image, variant and links checks are untouched.

## 3. Read-first list

- `.claude/skills/design-create-compositions/kit/contracts.md` (the file being rewritten)
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (`checkBinding`, ~1086 lines) and `scripts/check-candidate-bindings.js` (the CLI)
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `propBinding` already parses the projection kind; `resolvePropValue` returns no writer value for it and never throws
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (`validateGeoSurface`, `GEO_PROJECTIONS`) and `scripts/verify-canonical-section-coherence-fixtures.js` (`validateFraming` at :59, constants at :56, doc loop at :219, case list at :232)
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` `deriveBoundEntry` — the extraction-side dual-key refusal to mirror (read the raw value before `propBinding`)
- `.claude/skills/dev-build-astro/scripts/lib/page-data/projections.ts` — `office-towns` builder: same-office `geo_area` routes in plan order, excluding the page's own town member, items `{ title, href }`
- `.claude/hooks/tests/projection-binding.test.ts`, `geo-surface-projection.test.ts`, `framing-route-removal.test.ts` — the red proofs
- `design-create-compositions/test/aggregation.test.ts` :64 — the coherence fixture pair to update
- ponytail.md in the implement-issue skill folder

## 4. Change list

### contracts.md (`design-create-compositions/kit/contracts.md`)

1. Rule 13: keep the three exclusive content-authority branches exactly as written; delete the trailing "`propsSource` is a prop authority; it does not count as a content authority" sentence. Add after the branch text the per-prop rule: a writer or props-only section's `binding.props.<prop>` value may be `{ "projection": "<name>" }`, binding that prop to a script-built collection from the stamped page plan; the one registered prop projection is `office-towns` — the page's office's `geo_area` routes in plan order without the page's own town member, items `{ title, href }`. One prop holds one source: a raw value carrying `projection` together with `ref` or `literal` is refused.
2. Delete Rule 16 (Canonical prop source) whole. Do not renumber; the list already gaps at 20.
3. Rule 18: extend the geo-surface definition — currently "a section with declared role `service-area-grid` or `dataSource.projection` in `{county-grouped-cities, location-family-routes}`" — with a third disjunct: or a `binding.props` value `{ "projection": "<name>" }` with `<name>` a geo prop projection (`office-towns`).
4. Rule 21: extend the binding vocabulary to name the projection form `{ "projection": "<name>" }` beside `ref`/`literal`, and state the dual-key refusal.
5. Delete the `propsSource` optional-field bullet in the composition-v1 schema section and the `propsSource` bullet in the template-composition Content Area Section Fields. Remove the `propsSource` blocks from the template schema example JSON. In the composition-v1 `props` bullet delete the sentence "On `comp-section-service-area-grid`, literal `eyebrow`... — there is no literal escape; other `props` keys remain legal." (the whole prohibition dies with propsSource).
6. In the Candidate Binding shape documentation: add `{ "projection": "<name>" }` to the prop-value forms and the refusal sentence.
7. `kit/quickref.md`: verify it names none of the removed keys and no rule text that contradicts the new model (its only geo line is "One geo surface per page" — still true). No edit expected; if a contradiction exists, fix it minimally.

### candidate-binding.js (`checkBinding`)

1. Before parsing each raw `binding.props` value with `propBinding`: if the raw value is an object carrying `projection` as a string AND (`ref` present OR `literal` present), emit one `binding-invalid` finding whose target is the prop name. Read the existing `binding-invalid` emission for `outside` map malformedness as the shape pattern (same finding style, same producer `design-create-compositions`). This is the design's correction 5 N1 mirror of `derive.ts`'s `deriveBoundEntry`.
2. A projection-bound prop (successful `propBinding` parse of kind projection, or the raw value carrying `projection` alone) is exempt from `blank-shown`: shown coverage counts it as covered — mirror `derive.ts`'s check-mode rule. It is also exempt from the literal-target scan and the CTA href rules, and it claims no writer units. Do not exempt it from `props-misfit` membership judging (a phantom prop key not in the component's Props type is still a shape error).
3. Nothing else changes.

### verify-composition-rules-fixtures.js

1. `GEO_PROJECTIONS` gains `'office-towns'` — update: NO. Read the file first: `GEO_PROJECTIONS` names the `dataSource` projections. Add a separate set or extend the filter: `validateGeoSurface`'s geo-section filter gains a third disjunct — any value of `section.binding.props` that is an object carrying a string `projection` in the geo set. Add `'office-towns'` to whichever set the new disjunct reads (it is geo; it is not a navigation projection, so if the file uses one shared set for dataSource validation keep the two uses consistent — adding it to the geo set used only by the filter is correct).
2. Add the two new fixtures to the case list: `geo-surface-projection-negative` expects `GEO_SURFACE_MULTIPLE`; `geo-surface-projection-positive` passes. Read how existing cases declare expectations and copy that form exactly.
3. Strip `propsSource` keys from `kit/fixtures/composition-rules/positive.json` and `geo-surface-multiple-negative.json`; keep their `dataSource` grids intact. Both fixtures keep their verdicts (positive stays positive; the negative still has its location-family-routes surface).

### verify-canonical-section-coherence-fixtures.js

1. Delete `validateFraming`, the `FRAMING_LITERAL_FIELDS`/`FRAMING_REQUIRED_FIELDS` constants, the `CANONICAL_FRAMING_LITERAL` entry in the doc-check list, the call site at :176, and the fixtures `positive-framing-no-eyebrow`, `framing-missing-negative`, `framing-literal-negative`, `framing-unresolved-negative` from the case list; delete those four fixture JSON files from the fixture directory.
2. Strip `propsSource` keys (and the now-dead `unitSpecBlocks` fixture field wherever it only fed framing) from the kept fixtures `positive-local-business.json`, `links-empty-negative.json`, `variant-unknown-negative.json`. They keep their verdicts. If `unitSpecBlocks` is still read by remaining checks (it fed only framing — verify), remove the reader too.
3. The video, image, variant and links checks stay untouched.

### aggregation.test.ts

At :64 the coherence verifier's broken-fixture pair is `['links-empty-negative', 'framing-literal-negative']`; replace `framing-literal-negative` with `variant-unknown-negative` and update the :72 expectation `FAIL framing-literal-negative` to `FAIL variant-unknown-negative`. Nothing else changes. This is a test file edit — the commit needs the `Test-Change:` trailer (section 8).

### Text files

1. `design-create-compositions/SKILL.md`: delete the `unit_specs_path` input entry (:69-71) and its bullet in the input list (:174).
2. `subroutines/finalize/composition-validator.md`: delete the `unit_specs_path` input declaration (:23-25) and table row (:88), delete Gate 10 item 3 (:333, the whole framing/propsSource validation item), delete the checklist line :505, and rewrite Gate 10 item 1's copy of Rule 13/18 to match the new contracts.md text (read what item 1 currently says and align it).
3. `subroutines/build/page-composition.md` and `template-composition.md`: delete the `unit_specs_path` input declarations; delete the "emit a `propsSource` binding" steps (:158-171/:160-171); delete the checklist lines (:243/:255).
4. `subroutines/targeted/missing-slots.md` and `targeted/rendered-review.md`: delete the `unit_specs_path` input declarations.
5. `.claude/docs/canonical-data-sources.md`: delete the whole `## Unit-spec Prop Projections` section.
6. `design-create-components/libraries/canonical-sections/service-area-grid.md`: rewrite for the new model — the `dataSource` county-grouped form stays documented unchanged; the line "uses writer-owned framing copy hydrated into section `props` during composition-map creation" is removed; the `CANONICAL_FRAMING_MISSING` verifier bullet is removed; add documentation of the writer-binding form for a writer-framed geo section: writer `content_source`/`content_mapping` with `binding` refs for framing props and the town collection prop bound as `{ "projection": "office-towns" }` (one geo surface per page either way — a page uses one form or the other, never both). Keep it short; do not invent schema.

### Preconditions / wave records

- Chunks that must land first: none — you are W1.
- You own: the files listed above only. Do NOT touch `dev-build-astro` subroutines, blueprints, `write-content`, or `.claude/hooks/tests/fixtures/apply-change-routes` (other units own those).
- Shared test resource: none with other units (they edit no composition-rule or coherence fixture).
- Creation commit: 2218d41d02f9d1e5259e6465441f8fbf40d8c4a8

## 5. Do-not

- Do not write or edit any test file except the one prescribed aggregation.test.ts fixture-name swap. A red planned test after correct implementation is a mismatch returned to A.
- Do not renumber validation rules or reformat unrelated text; smallest correct diff.
- Do not add a `propsSource` refusal to `normalizeContentAuthority` or anywhere else — the design explicitly says nothing writes the key once guidance is gone.
- Do not run `git stash` ever — worktrees share one stash. To set work aside, commit it as WIP and before returning `git reset --soft <creation commit>`, then make the unit's one commit.
- Do not change scope or interfaces; return a mismatch with evidence instead — the exception is a revised brief from A.
- Restated: no test edits beyond the prescribed one, no stash, no scope creep; mismatch over improvisation.

## 6. Ordered steps

1. Read contracts.md, candidate-binding.js relevant regions, derive.ts's `deriveBoundEntry` refusal, the three red test files.
2. Rewrite contracts.md (steps per section 4.1). AC: file carries no removed key; Rule 13/18/21 read per decision.
3. Edit candidate-binding.js. AC 1, 2: run the projection-binding tests.
4. Edit verify-composition-rules-fixtures.js + strip fixtures + wire the two new fixtures. AC 3, 5.
5. Edit verify-canonical-section-coherence-fixtures.js + delete/strip fixtures + aggregation.test.ts swap. AC 5.
6. Edit the text files (SKILL.md, 5 subroutines, canonical-data-sources.md, service-area-grid.md).
7. Run the full command set in section 7; `framing-route-removal` will report remaining hits in files owned by other units — record them, they are not yours.
8. `bun install --frozen-lockfile --backend=copyfile` in your worktree before running tests if node_modules is absent.
9. Commit once.

Advisory size: ~14 files, under 70 turns.

## 7. Commands

Run each through `akrogon run-check --name u1-<label> -- <cmd>` from your worktree root:

- `bun test ./.claude/hooks/tests/projection-binding.test.ts` (must go green)
- `bun test ./.claude/hooks/tests/geo-surface-projection.test.ts` (green)
- `bun run test:composition-rules` (green — the whole fixture suite)
- `bun run test:canonical-section-coherence` (green)
- `bun test ./.claude/hooks/tests/framing-route-removal.test.ts` (expected red overall — report which hits remain; they must be only in dev-build-astro subroutines, blueprints, write-content files, or the apply-change fixture)

## 8. Done-when, evidence and report

All section-7 commands run with their `check <label>: <exit> <path>` lines cited; criteria 1-3 green; criterion 4 green for your owned files with remaining hits enumerated; criterion 5 green. Commit message trailers required: every existing fixture JSON you strip or delete is a test-file path (`fixtures/` segments) — add one `Test-Change: <exact path> composition-contract-by-prop brief: deletes the unit-spec framing route (propsSource/canonical_section_props/service-area-framing); no test expectation otherwise changed` per file; same for `aggregation.test.ts` (cite the framing-fixture deletion as the reason). Commit in one commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
