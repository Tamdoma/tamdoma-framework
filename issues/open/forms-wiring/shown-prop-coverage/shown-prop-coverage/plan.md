# shown-prop-coverage — plan

# Brief

Fix `binding.shown` coverage at the composition-coverage boundary. A `shown`
prop must resolve through the binding contract (`binding.props[prop]`) the same
way `candidate-binding.js` `blank-shown` does: `{literal}` resolves verbatim,
`{ref}` resolves through writer units, and a prop absent from `binding.props`
fails. `section-contract.js` `shownFieldErrors` (line 135) must not read
`entry[field]`. Missing or blank still fails with
`SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>` naming the section and
prop. Producer instructions (`page-composition.md`, `template-composition.md`)
state that shown props must be bound and resolvable. Criterion 3 needs a fresh
real composition-spine recapture recorded with revision/date/command.

# Problem

`shownFieldErrors` reads `entry[field]` while the real resolver
(`candidate-binding.js:898` `blank-shown`, `candidate-binding.js:1080`
`resolvePropValues`) reads `binding.props`. A composition whose shown props are
bound through literals, refs, or block-carried writer units fails
`SECTION_FIELD_EMPTY` at gate 11 even though extraction-time `checkBinding`
already proved the same props resolve. `extract-template-family.ts:572`
`checkRequiredFields` carries the same `entry[field]` defect and halts template
extraction before the coverage gate ever runs.

Resolution needs a writer-style inventory at the coverage boundary. The writer
markdown is not available to `verify-composition-coverage.js` (no writer arg in
`verification-gates.json`), so the inventory is synthesized from the extracted
`entry` itself: `entry.blocks[]` and non-structural entry fields are exactly the
writer residue that extraction persisted.

# Why this approach

One contract, three consumers. `resolvePropValues` already implements the exact
target semantics — literal verbatim, `ref` through units by `source_ref` and
`localId`/`slug`, blank detection — and `checkBinding` uses it at extraction
time. Moving it (and its helper set) into a `_shared/libraries/` module lets
`section-contract.js` call it directly, while `candidate-binding.js` keeps its
existing `module.exports` names by re-exporting, mirroring the
`_shared/libraries/component-loader/` precedent (#276). No gate-arg threading,
no new inputs, no duplicated resolver logic. The entry-derived inventory is the
only provenance available past the extraction boundary; its two known
approximations (all-source attribution, synthesized non-heading localIds) are
named under Residual risks.

# Decisions

- **D1 — Shared resolver module.** Move `bindingPropsOf`, `propBinding`,
  `parseRef`, `isHeading`, `valueBlank`, `resolveRefTargets`,
  `resolvePropValue`, and `resolvePropValues` from
  `.claude/skills/design-create-compositions/scripts/lib/binding/candidate-binding.js`
  into `.claude/skills/_shared/libraries/binding-resolution/index.js`
  (new file, CommonJS, `module.exports` naming the same set). Rewire
  `candidate-binding.js` to `require` it and re-export the same names so
  `action-check.js` and `check-extracted-entries.js` are untouched.
- **D2 — `shownFieldErrors` resolves through binding.** Replace the
  `resolveEntryField` lookup in `section-contract.js` `shownFieldErrors` with:
  build `values = resolvePropValues(binding, entryInventory, {}, {})`; for each
  `binding.shown` prop emit `{ role: 'shown', field }` when
  `!hasOwnProperty(values, field) || valueBlank(values[field])`. Void
  `binding`/`binding.shown` still returns `[]`. Error text stays
  `SECTION_FIELD_EMPTY:<page>/<sectionId>:shown:<field>`.
- **D3 — `entryInventory(entry, binding)`.** File-local helper in
  `section-contract.js` returning `{ sources, units }`: `sources` =
  `binding.sources`; for every declared source emit (a) units from each
  non-structural entry field (skip `sectionId`, `parseStatus`, `component`,
  `sourceRawKey`, `blocks`, `meta`) flattened via
  `normalizeRequiredFieldValue`, and (b) per `entry.blocks[]` block a heading
  unit (`localId`/`slug` via `slugifyN1Heading`, `id` = `source#localId`) plus a
  content unit (`kind: 'paragraph'`, `container` = heading id). Unit shapes
  mirror writer units (`localId`, `slug`, `id`, `container`, `text`, `kind`,
  `source_ref`) so `resolveRefTargets` fragment and nested-heading logic is
  exercised for real.
- **D4 — Extraction parity.** `section-contract.js` exports
  `requiredSectionFieldErrors` and `addRequiredSectionFieldErrors`;
  `extract-template-family.ts` `checkRequiredFields` delegates to
  `requiredSectionFieldErrors(section, entry)` so roles and shown halts at
  extraction are identical to gate 11 (one violation format, no duplicate
  loops).
- **D5 — Producer doc wording.** In `page-composition.md` and
  `template-composition.md` binding-contract sections: every prop named in
  `binding.shown` must be bound in `binding.props` (`{literal}` or `{ref}`) and
  resolve non-blank. Update `phases/content-extraction.md` Step 3c wording from
  "top-level entry field" to binding-resolved. `kit/contracts.md` already
  documents `shown` as rendering props — no edit.
- **D6 — Recapture + coverage proof.** Fresh `record-composition-spine.ts` run
  against a scratch consumer under `.temp/`; run `verify-composition-coverage.js`
  against the recorded extraction outputs (`--project-path` = recorded consumer
  root, `--composition-maps-path`, `--component-library-path`,
  `--component-root` bound at real component sources so `loadComponentProps`
  binds). `report.md` records revision, date, and the two literal commands.

# Alternatives considered

- **O1 — Pass `--writer-content-path` into the coverage gate.** Rejected: gate
  args bind to keys declared on the SKILL/subroutine inputs; `writer_content_path`
  exists on `build-verify.md` but not `post-build-gate.md`, so the change threads
  through the subroutine registry and the `.spec` workspace path into a read-only
  gate — wider blast radius than the defect.
- **O2 — Check `binding.props` presence without resolving refs.** Rejected: a
  bound `{literal:""}` or a dead `ref` would pass; criterion 2 requires blank
  values to fail.
- **O3 — Leave `extract-template-family.ts` `checkRequiredFields` alone.**
  Rejected: template extraction hits the same false halt earlier than gate 11;
  D4 removes the duplicated logic rather than patching a second copy.
- **O4 — Skip `blank-shown` in `check-extracted-entries.js` pass-2
  (`valueBinding`).** Rejected after inspection: `synthesize` already binds
  every entry key as `{literal}`, so pass-2 `blank-shown` verdicts already equal
  the target contract; no edit needed there.

# Environment

- `bun install --frozen-lockfile --backend=copyfile` already run in the leaf
  worktree (recorded lesson: leaf worktrees arrive without `node_modules`).
- `env_names: []` — no secrets required.
- The recorder launches `claude -p --output-format json --model
  claude-sonnet-5-5 --effort medium --allowedTools Skill` per session
  (readiness.yaml); U3 assumes CLI auth holds, as proven by proof-34/35
  recordings.

# Interfaces

- `.claude/skills/_shared/libraries/binding-resolution/index.js` (new):
  `resolvePropValues`, `resolvePropValue`, `resolveRefTargets`, `propBinding`,
  `bindingPropsOf`, `parseRef`, `isHeading`, `valueBlank`.
- `section-contract.js` (changed): `shownFieldErrors` new semantics;
  `module.exports` unchanged plus `requiredSectionFieldErrors`,
  `addRequiredSectionFieldErrors`, `slugifyN1Heading` re-export not needed
  (require `n1-source.js` directly, same folder).
- `candidate-binding.js` (changed): requires the shared module; identical
  export surface.
- `extract-template-family.ts` (changed): `checkRequiredFields` body delegates;
  signature stays `(section, entry, componentId, slug)`-shaped for callers.

# Tests

Test files (all committed before product code):

1. `.claude/skills/dev-build-astro/test/section-required-fields/pass-custom-shown-literal/fixture.json`
   — literal `heading` + `ref` `body`; pre-fix
   `[FAIL] pass-custom-shown-literal expected pass` with
   `SECTION_FIELD_EMPTY:contact/cta:shown:heading` and `shown:body`.
   Command: `akrogon run-check --name 'section-required-fields-criterion-red' -- bun run test:section-required-fields`
   (log: `implementation/check-section-required-fields-criterion-red-1792274206934-2774639.log`)
   Criteria: 1.
2. `.claude/skills/dev-build-astro/test/section-required-fields/pass-custom-shown-ref-blocks/fixture.json`
   — both shown props `{ref}`-bound, values held in `entry.blocks`; pre-fix
   `SECTION_FIELD_EMPTY:about/story:shown:heading` and `shown:body`.
   Command: same suite. Criteria: 1.
3. `.claude/skills/dev-build-astro/test/section-required-fields/pass-template-shown-ref-entry/fixture.json`
   — template lane, `body:{ref:'intro'}`, content in `service-body` blocks;
   pre-fix `SECTION_FIELD_EMPTY:service/plumbing/service-body:shown:body`.
   Command: same suite. Criteria: 1.
4. `.claude/skills/dev-build-astro/test/section-required-fields/fail-custom-shown-blank-literal/fixture.json`
   — `{literal:""}` shown prop; expects
   `SECTION_FIELD_EMPTY:contact/cta:shown:heading`. Pre-fix verdict passes for
   the wrong reason (entry lookup); post-fix it passes through the resolved
   blank. Command: same suite. Criteria: 2.
5. `.claude/skills/dev-build-astro/test/section-required-fields/fail-custom-shown-unbound/fixture.json`
   — `subheadline` in `shown` but not `binding.props`; expects
   `SECTION_FIELD_EMPTY:contact/cta:shown:subheadline`. Command: same suite.
   Criteria: 2.
6. `.claude/skills/design-create-compositions/kit/fixtures/composition-rules/shown-unbound-negative.json`
   plus its name in `verify-composition-rules-fixtures.js` (hardcoded list) —
   props-only `cta` section, `shown:['headline','ctaText']` with `ctaText`
   unbound; expects `SECTION_FIELD_EMPTY` halt through the binding path.
   Command: `akrogon run-check --name 'composition-rules-criterion' -- bun run test:composition-rules`
   (already green post-list-edit: `check-composition-rules-criterion-2` log).
   Criteria: 2.
7. Criterion 3 proof (not a committed test): fresh
   `record-composition-spine.ts` run + `verify-composition-coverage.js` on the
   recorded outputs; revision/date/commands + transcript named in `report.md`.

# Residual risks

- **R1** — `entryInventory` attributes every unit to every declared
  `binding.sources[]` entry. A single `ref` on a multi-source binding resolves
  the union; a dead per-source `ref` could pass if another source produced
  content. Extraction-time `checkBinding` catches that earlier; documented
  approximation, not a new failure class.
- **R2** — Synthesized non-heading `localId`s (`paragraph-N`) need not equal
  writer numbering; `#fragment` refs only match slugified block headings, same
  as `localId`-anchored writer units.
- **R3** — The two `fail-custom-shown-*` fixtures' expected halt pre-exists the
  fix (fail verdict, wrong mechanism). The pre-fix red proof is carried by the
  three `pass-*` fixtures; stated here to keep the record honest.
- **R4** — U3 depends on the `claude` CLI child spawning inside a worker
  (proof-34/35 evidence says yes; if auth fails, recapture is operator-run
  instead — flag in report rather than silently skipping).

# Files

- `test/section-required-fields/{pass-custom-shown-literal,pass-custom-shown-ref-blocks,pass-template-shown-ref-entry,fail-custom-shown-blank-literal,fail-custom-shown-unbound}/fixture.json` → criteria 1, 2.
- `design-create-compositions/kit/fixtures/composition-rules/shown-unbound-negative.json` + `scripts/verify-composition-rules-fixtures.js` (name list) → criterion 2.
- `_shared/libraries/binding-resolution/index.js` (new) → D1.
- `design-create-compositions/scripts/lib/binding/candidate-binding.js` → D1.
- `dev-build-astro/scripts/lib/composition/section-contract.js` → D2, D3, D4.
- `dev-build-astro/scripts/extract-template-family.ts` → D4.
- `design-create-compositions/skills/page-composition.md`,
  `template-composition.md` → D5 (actual paths: skill markdown files listed in
  design.md wording).
- `dev-build-astro/phases/content-extraction.md` → D5.
- Scratch recordings under `.temp/` (gitignored, evidence only) → D6, criterion 3.

# Checklist

Wave 1 (parallel):

- [ ] **U1 — Code.** D1+D2+D3+D4. Owns: `_shared/libraries/binding-resolution/`,
      `candidate-binding.js`, `section-contract.js`, `extract-template-family.ts`.
      Verify: `bun run test:section-required-fields` (all PASS),
      `bun run test:composition-rules`, `bun run test:check-extracted-entries`,
      `bun run test:extract-template-family`, `bun run test:internal-gate-function`.
- [ ] **U2 — Docs.** D5. Owns: `page-composition.md`, `template-composition.md`,
      `phases/content-extraction.md`. Verify: wording-only, grep for stale
      "top-level entry field" phrasing.

Wave 2:

- [ ] **U3 — Recapture.** D6, depends on U1. Fresh composition-spine recording
      into a scratch `.temp/` consumer; coverage gate green against recorded
      outputs; `report.md` gains revision/date/commands and transcript path.

## Implementation notes

2026-10-18 (implement A):

- Rebase onto `origin/main` `fc4baf7c3` verified the plan unchanged:
  `shownFieldErrors` still reads `entry[field]`; `resolvePropValues` signature
  and `blank-shown` semantics are as planned.
- Criterion-3 recapture driver refined: the committed "recorded composition
  fixture the recapture replaces" (design's own words) lives at
  `.claude/hooks/tests/fixtures/composition-spine/recordings/{stage-2,stage-6,stage-10}`
  and is produced by
  `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts`
  (`claude -p`, Sonnet 5.5 medium, `--allowedTools Skill` — the same launch
  contract the design names). `record-composition-spine.ts` writes only
  gitignored `.temp/` evidence, so U3 runs capture.ts stages 2, 6, 10 in
  order, proves coverage against the captured outputs, and commits the
  refreshed fixture bytes. U3 does not edit committed test expectation code;
  changed recorded bytes are fixture state, not expectation edits.
- The seven planning-era test paths are recorded under `frozen:`; a
  trailer-only commit at pass end re-cites them per the Test-Change rule
  (planning-era trailers do not count).
- `candidate-binding.js` lives at `lib/candidate-binding.js` (not
  `lib/binding/`); plan D1's move list applies at that path.
