# Plan: shape-membership

One shared declaration rule in `section-shape-contract.ts` consumed by both retired copies, a
membership refusal beside the bindings gate in composition finalize (doc check + fixture
verifier), the components step declaring `hero` and recording block-shape labels as evidence,
and two canonical sections from Buffalo's verified files. All A picks. Test change committed
first: `git log -1` on branch `shape-membership`.

## Worktree and read-first paths

Worktree `/home/ivan/.akrogon/worktrees/framework/shape-membership` (branch `shape-membership`).
`bun install` done. Read first:

- `.claude/skills/_shared/schemas/section-shape-contract.ts` — contract home; `.md` sibling is the doc.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` L94-98 (`requiresConsumesShape`), L71 (`SHAPE_OPTIONAL_CATEGORIES`), L502-512 (call site, `COMPONENT_SHAPE_UNDECLARED` emission).
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` L186-191 (`validateComponentEntry`), L412-421 (map scan synthesizing `content_rendering` from `source`/`contentArea`).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` L189-205 (role vocabulary + declaration rules; the membership rule goes beside them).
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` — fixture validator home; `validateShapeMembership` + fixtures already committed.
- `.claude/skills/design-create-components/kit/contracts.md` coverage contract (`consumes_shape` column), `subroutines/phases/whole-skill-default.md` Steps 4b-4c and Step 6/map write, `subroutines/analysis/shape-merge.md`, `libraries/canonical-sections/client-gallery.md` (frontmatter pattern).
- Buffalo evidence: `.claude/skills/test-verify/kit/fixtures/finished-site-review/buffalo-cut/composition-maps/templates/*.json` (`comp-section-note`→`section-intro`, `comp-section-text-units`→`body-prose`, `comp-section-hero`→`hero`).

## Decisions

- **D1 — shared rule is the union of both copies' triggers.** `componentRequiresShape(id, entry)` in
  `section-shape-contract.ts`: true when `entry.content_rendering === true`, when `id` starts with
  `comp-section-`/`comp-block-`, or when a map signal is present (`source === 'content'`,
  `contentArea` set, or `consumes_shape` is an array) — minus `SHAPE_OPTIONAL_CATEGORIES`
  `{atoms, navigation, form-elements, layout, overlays}`. Union keeps each copy's refusal power:
  the JS copy already required `source: 'content'` heroes; the TS map path already synthesized
  `content_rendering` from the same signals (scanner L414). Net new refusals: only fixture-case
  components carrying map signals, which no committed fixture has.
- **D2 — membership contract.** Every section with declared role(s) (`shape`, or
  `content_atoms[].role` values) whose `component` resolves to a map entry requires
  `roles ⊆ entry.consumes_shape`: missing roles → `HALT: COMPONENT_SHAPE_MISMATCH: [page]/[sectionId] shape=[roles] component=[component]`; empty/absent `consumes_shape` on that bound entry →
  `HALT: COMPONENT_SHAPE_UNDECLARED` naming the same three. Plus one map-level pass: any entry
  where `componentRequiresShape` and `consumes_shape` is empty/absent → `COMPONENT_SHAPE_UNDECLARED`.
  Unknown component or absent map defers to the bindings check (design A: own check beside it,
  not inside `check-candidate-bindings.js`).
- **D3 — proof home is the fixture verifier.** `validateShapeMembership` in
  `verify-composition-rules-fixtures.js` + `fixture.componentMap` (full `_component-map.json`
  shape). `test:composition-rules` and `aggregation.test.ts`'s `runVerifier` now spawn `bun`,
  not `node`: the contract is `.ts` and node cannot require it (verified: node -e require →
  SyntaxError on `export`). Both consumers already run under `bun`, so `require('....ts')` works.
- **D4 — hero declaration.** The components step emits `consumes_shape: ["hero"]` on every
  component it builds for a hero section: literal row in `design-create-components/kit/contracts.md`
  coverage contract + Step 6 instruction in `whole-skill-default.md`.
- **D5 — block-shape labels.** `analysis/shape-merge.md` and `whole-skill-default.md` Step 4c:
  merge records `block_shapes` (each shape's contributing `blocks[].type` labels from the sampled
  `shape-manifests/<unit>.yaml`) on `_section-inventory.yaml` entries as evidence, never a halt.
- **D6 — canonical sections.** `libraries/canonical-sections/comp-section-text-units.md`
  (`body-prose`) and `comp-section-note.md` (`section-intro`) authored from the Buffalo
  compositions, `client-gallery.md` frontmatter shape.
- **D7 — recorded maps untouched.** Design A correction forbids hand-edits. Verified clean already:
  the fidelity replay map (`internal-gate-function/recordings/fidelity/project/_component-map.json`)
  satisfies the union rule (`comp-section-hero` declares `['section-intro']`, `comp-rich-text`
  declares `['body-prose']`); the doc-gate membership check has no CLI, so no replay runs it; the
  scanner's map scope (`design-create-components/`) contains no `_component-map.json`. No
  re-records needed.

## Units and waves

Test change (committed): fixtures `shape-membership-{negative,undeclared-negative,positive}.json`,
`validateShapeMembership` + docs codes `COMPONENT_SHAPE_UNDECLARED`/`COMPONENT_SHAPE_MISMATCH` +
registration in `verify-composition-rules-fixtures.js`, `package.json` runner swap, `aggregation.test.ts`
spawn swap, new `.claude/hooks/tests/shape-membership-contract.test.ts`.

- **Wave 1 — U1: contract exports.** `section-shape-contract.ts`: add
  `SHAPE_OPTIONAL_CATEGORIES: string[]`, `EntryShape` type (`category?`, `source?`, `contentArea?`,
  `content_rendering?`, `consumes_shape?`), `componentRequiresShape(id, entry)` per D1. Must land
  first — every consumer and test imports it.
- **Wave 2 — U2, U3, U4 (disjoint paths, parallel):**
  - U2: `verify-mockup-fidelity.js` — delete `requiresConsumesShape` + local
    `SHAPE_OPTIONAL_CATEGORIES`, require both from the contract (pattern:
    `check-candidate-bindings.js:356` `require('../../_shared/libraries/landing-census.ts')`),
    keep the `COMPONENT_SHAPE_UNDECLARED` error text.
  - U3: `scan-section-shape-alignment.ts` — `validateComponentEntry` delegates its gating to
    `componentRequiresShape(component.id, component)`; map path passes the raw entry plus `id`
    (its `content_rendering` synthesis collapses into the shared rule); keep finding kinds,
    `LEGACY_FLAT_CONSUMER`, and `validateCompositionFixtures`' own prefix scoping unchanged.
  - U4: `composition-validator.md` + `design-create-compositions/kit/contracts.md` — add the D2
    rule text beside the declaration/vocabulary rules (`HALT:` lines must appear literally; the
    docs assertion requires `HALT: COMPONENT_SHAPE_MISMATCH` and `HALT: COMPONENT_SHAPE_UNDECLARED`)
    and a matching contract row.
- **Wave 3 — U5, U6 (disjoint, parallel):**
  - U5: `design-create-components/kit/contracts.md` (`["hero"]` coverage row),
    `subroutines/phases/whole-skill-default.md` (hero declaration + `block_shapes` evidence in
    Step 4c/Step 6), `subroutines/analysis/shape-merge.md` (`block_shapes` output field).
  - U6: `libraries/canonical-sections/comp-section-text-units.md` + `comp-section-note.md`,
    and `subroutines/build/component-construction.md` only if it enumerates canonical sections.

Doc impact: the agent-facing docs above are the whole list; no `docs/` page affected.

## Verification

Criterion → proof (tests committed red):

- **V1** (refuses undeclared `comp-hero`, naming section+shape+component):
  `bun run test:composition-rules` — `shape-membership-negative` (mismatch incl. `comp-hero`),
  `shape-membership-undeclared-negative` (declaration), docs assertions force the `HALT:` text.
  Recorded red: `implementation/check-composition-rules-red-*.log` — 3 fixture FAILs on missing
  `componentRequiresShape` + 2 docs FAILs. The naming requirement lives in the produced halt
  string (`[page]/[sectionId] shape=[roles] component=[component]`); beyond the code prefix the
  format is read by the reviewer, not asserted (function-over-form).
- **V2** (Buffalo-shaped synthetic passes): `shape-membership-positive` fixture in the same
  command + `bun test --isolate ./.claude/hooks/tests/shape-membership-contract.test.ts` —
  `["hero"]` contract row, both canonical files exist with their roles, `block_shapes` evidence
  instruction present. Recorded red: `implementation/check-shape-membership-test-red-*.log`
  (SyntaxError: export not found).
- **V3** (one shared rule): same test file — union semantics cases and the no-second-copy
  greps (`requiresConsumesShape`, `function validateComponentEntry` gone, `componentRequiresShape(` present in both consumers).
- **V4** (hero declaration, canonical sections, evidence-not-halt): same test file's
  components-step describe block.
- **Regression set** (all local, run after product lands):
  `bun test --isolate ./.claude/hooks/tests/scan-section-shape-alignment.test.ts ./.claude/hooks/tests/fidelity-role-source.test.ts ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/internal-gate-function.test.ts ./.claude/hooks/tests/reader-consistency.test.ts ./.claude/skills/design-create-compositions/test/aggregation.test.ts`,
  `bun .claude/hooks/scripts/scan-section-shape-alignment.ts`, `bun run hooks:typecheck`.
  Then `bun run framework:verify:cheap` as the cheap lane.

No paid launches needed — every proof is local. Each command above ran through
`akrogon run-check --leaf <leaf>` during planning only for the two recorded reds; the
implementation replays them green.

## Conditions traced (skill §53)

- C1 "refuses … whatever its prefix": union covers `comp-hero` via `source: 'content'` and
  `content_rendering`; the negative fixture's `comp-hero` entry uses exactly the recorded-map
  shape (`source: content`, `heroes-banners`, no signal it can't carry).
- C2 "naming section and shape and component": the halt string carries `pageLabel/sectionLabel`,
  missing `shape=` list, and `component=`; `sectionLabel` prefers `consumer` → `content_mapping`
  → `content_source` → `order:`.
- C3 "own check beside the bindings check, not inside check-candidate-bindings.js": the rule text
  sits in the content-rendering rule group; no edit to `check-candidate-bindings.js`; the
  `--component-library passed at Gates 12 and 13` assertion stays green untouched.
- C4 "never a halt" (block labels): `block_shapes` is an output field only; no finding, no gate —
  asserted indirectly by the absence of any halt wording is a reviewer read; mechanical side keeps
  the literal `block_shapes` + `evidence` strings.

## Implementation notes

- 2026-11-24 (check.fix A, B F1): D3's "proof home is the fixture verifier" was wrong — a doc
  check without an executable behind it can be dropped from finalize unnoticed. Corrected means:
  the membership check becomes a real script `design-create-compositions/scripts/check-section-shape-membership.js`
  exporting `shapeMembershipHalt(compositions, components)`; `verify-composition-rules-fixtures.js`'s
  `validateShapeMembership` delegates to it (one implementation); Gate 4.7 invokes it as its own
  command beside Gates 12/13; criterion proof adds a CLI spawn test. Old means: doc + inline fixture
  validator only. New means verified red before (`SyntaxError`/missing script on the new test,
  recorded) and green after (`test:composition-rules` + the new test file pass).
- 2026-11-24 (check.fix A, B F2): diagnostic priority corrected — the bound-section pass runs
  before the map sweep, so a bound `comp-hero*` with no `consumes_shape` refuses with
  `COMPONENT_SHAPE_UNDECLARED: [page]/[sectionId] shape=[roles] component=[component]` (names all
  three, as criterion 1 requires), not the bare component id. `shape-membership-undeclared-negative`'s
  `expectedHalt` strengthened from the code prefix to the full string.
- 2026-11-24 (check.fix A, B F3): D2's "component resolves to a map entry" corrected — in atom
  mode each `content_atoms[].role` checks against the map entry of its `atom` component (the
  consuming child), never the wrapper `component`; legacy `shape` keeps checking `component`.
  `shape-membership-atom-positive` covers the shell-not-declaring-child-role case that the old
  mapping wrongly refused; `shape-membership-atom-negative` covers a wrong child declaration.

## Open limitation

The membership check is executable (`check-section-shape-membership.js`) and the validator doc
invokes it beside Gates 12/13, but whether the finalize route actually runs that command remains
model-facing — the reviewer reads the doc placement; the fixture boundary proves the checker
itself.

## Risks

- R1 (was map-editing): retired — D7 verifies no recorded map breaks; no sweep needed.
- R2: union rule slightly widens the fixture-case trigger (signals on non-prefixed ids). No
  committed fixture or recording hits it; named anyway because it is the semantic seam.
- R3: `node` still runs `test:composition-rules` nowhere else — verified: only `package.json` and
  `aggregation.test.ts` spawn it; both now use `bun`.

## Implementation notes

- 2026-11-24 — per brief criterion 4 and design decision 2a, Step 4b collects block-shape labels for every completed stem member. Step 4c carries the labels by unit and section in `_section-inventory.yaml` for Step 6. Only the representative manifests drive the existing shape inventory and frequency counts.
