# Plan: heading-only-ref

Slot A synthesis, 2026-11-05. Brief: compositions bind a heading alone with
`<source>#<slug>@heading`; the shared resolver resolves the heading text only,
never its nested units. Design locks: binding decision 3a plus corrections
(`parseRef` returns `{source, frag: '<slug>', headingOnly: true}`; resolver
honours it on every path; N:1 accepts a unique heading match of any level;
`entryInventory` emits top-level heading fields as heading units;
`propTargetedProps` maps heading-only refs onto `source#field-K` with the
form retained; `process-steps` emits the section heading when bound or
shown; `synthesize` unchanged). The design names no `Open for the plan:`
questions.

## Read-first

- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `parseRef`,
  `resolveRefTargets`, `resolvePropValue(s)` (D1, D2).
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  — `checkBinding` prop-resolution loop, `uniqueH3Match` N:1 slice check,
  sibling collision loop (D3).
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
  — `entryInventory`, `propTargetedProps`, `shownFieldErrors` (D4, D5).
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` —
  `applyRoleProjection` `process-steps` case and its call site in
  `extractPage` (D6).
- `.claude/skills/design-create-compositions/kit/contracts.md` (Candidate
  Binding ref grammar), `subroutines/build/page-composition.md` (Binding
  emission), `subroutines/build/template-composition.md` (binding paragraph)
  (D7).
- `.claude/hooks/tests/composition-spine.test.ts` stage 5 — `checkBinding`
  test conventions; `.claude/hooks/tests/extract-template-family-spine.test.ts`
  — extraction + coverage invocation pattern;
  `.claude/hooks/tests/extracted-entries-regressions.test.ts` —
  `check-extracted-entries` invocation pattern.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/pass-full/` —
  minimal check fixture layout (writer, manifests, log, component stubs).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` —
  `synthesize` (unchanged), `auditCoverage`, call sites of `checkBinding`.
- `learnings/LESSONS.md` — no reusable lesson for this mechanism.

## Decisions

- D1: `parseRef` strips one trailing `@heading` token from the `#` fragment
  and returns `{source, frag: '<slug>', headingOnly: true}`. A source string
  carrying `@` with no `#` is untouched. The returned `headingOnly` is
  `true` or absent (falsy): every existing `frag` consumer sees the bare
  slug unchanged (B F3).
- D2: `resolveRefTargets` resolves a `headingOnly` ref only when `exact`
  holds exactly one unit and it is a heading; the result claims that unit
  alone (no container expansion, no row-part add-on needed but the shared
  `withRowParts` path stays). Zero matches, a non-heading match, or a
  multi-unit match return `{units: [], missing: true}` — an unresolved ref,
  never an empty claim (correction: "returns missing for a non-heading or
  duplicate target").
- D3: `checkBinding` N:1 check: when `headingOnly` is true on a ref to a
  shared source, the slice check accepts a unique heading match of any
  level (`uniqueH3Match` unchanged for plain refs). A dangling `headingOnly`
  ref on a shared source reports `n1-unresolved`; on an unshared source it
  reports `unresolved-ref` — the existing dangling loop already splits on
  `frag !== null && sharedSources.has(source)` and needs no change.
- D4: `entryInventory` emits a `kind: 'heading'` unit for top-level heading
  fields — keys `heading`, `headline`, `headingLine1`, `headingLine2` —
  keeping the `field-<key>` localId convention with no text slug. A field
  heading unit resolves only as `src#field-<key>`: giving it a text slug
  would collide with the block heading of the same text (two exact heading
  matches -> missing under D2) in the common bound-heading case.
  Non-heading field units stay `kind: 'paragraph'`. A non-heading field
  never satisfies `@heading` because D2 requires the target kind.
- D5: `propTargetedProps` maps a heading-only ref `src#slug@heading` on
  prop K to `src#field-K@heading` when no non-field heading unit's slug
  equals `frag` (block-heading precedence, per correction text). When a
  block heading matches, the ref is left as written and resolves that
  heading unit alone. Keeping `@heading` on the remapped ref preserves the
  form: `field-K` must be a heading unit (D4) or the ref dangles. Writer
  slugs reach the field through this remap only.
- D6: `applyRoleProjection` gains the section (or its `binding`) as a
  parameter, caller updated in `extractPage`. The `process-steps` case sets
  `entry.heading = sectionHeading` when `sectionHeading` is non-empty and
  `section.binding` binds or shows `heading`
  (`binding.props.heading` exists or `binding.shown` includes `'heading'`).
  Recorded limitation (kept): a composition binding a non-`heading` prop to
  the section heading extracts `entry.heading`, not `entry[<that prop>]`;
  the vocabulary `component_props` for `process-steps` has no heading prop
  today, so `heading` is the only name compositions teach.
- D7: `kit/contracts.md` Candidate Binding ref grammar gains the
  `<source-id>#<slug>@heading` form (shape line, `props` bullet, rule 21
  mention); `page-composition.md` Binding emission and
  `template-composition.md` binding paragraph each state the form and its
  use — a heading bound beside its own steps or rows.
- D8: Extraction compatibility requires `steps` bound as the plain slice
  ref `src#slug` (resolves through `entryInventory` block units), not an
  ordered-step ref list (entry inventory carries no ordered-step units, so
  `shown` resolution would dangle). The heading prop uses `@heading` so its
  resolved value is the heading text alone. Prop overlap on the heading
  unit inside one binding is permitted: `broken-relation` checks pairs of
  props only for price-of and step-order, not heading/step overlap, and
  sibling collision is per-binding.
- D9: No changes to `check-extracted-entries.js` `synthesize` or
  `auditCoverage` (design lock): headings certify through the direct-value
  audit, steps certify through `blocks[].content` full-text containment.
- D10: Proof boundary: new tests only, one tmpdir-generated mini-fixture
  inside the extraction test; no spine fixture or recording edits
  (recordings replay unchanged).

## Condition cases traced

- C1 (heading prop value is the heading text alone): D2 carries it;
  temporary edit E1 (ignore `headingOnly` in `resolveRefTargets`) breaks it
  — shown red below.
- C2 (extracted entry separates heading and steps): D6/D4/D5 carry it;
  natural red at `checkRequiredFields` (`SECTION_FIELD_EMPTY`) and at the
  `entry.heading`/`steps` assertion — shown below.
- C3 (plain refs unchanged): D1/D2 keep `headingOnly` falsy on old forms;
  E1 also breaks the single-prop slice value assertion — shown below.
- C4 (bad targets unresolved; unique-H2 N:1 pass): D2 guards the form; E1
  makes the non-heading/duplicate/N:1 cases fail their assertions — shown
  below. D4's "non-heading field never satisfies" is E1-equivalent at the
  entry boundary (a `field-K` paragraph unit would resolve if D4/D2 were
  dropped); covered by T5 cases with the same E1 red run.
- C5 (instructions state the form): D7; natural red (files lack the token).

## File / criterion checklist

Wave 1 (parallel):

- U1 — resolver + checker (C1, C3, C4):
  - `.claude/skills/_shared/libraries/binding-resolution/index.js` (D1, D2)
  - `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
    (D3; `checkBinding` N:1 region only per shared-file lock)
  - `.claude/hooks/tests/heading-only-ref.test.ts` (T1–T4)
- U3 — instructions (C5):
  - `.claude/skills/design-create-compositions/kit/contracts.md` (ref-grammar
    paragraph only; Fragment paragraph belongs to template-anchor-ids)
  - `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`
  - `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`
  - `.claude/hooks/tests/heading-only-instructions.test.ts` (T6)

Wave 2 (needs U1 landed — `propTargetedProps` consumes `parseRef`'s
`headingOnly` flag; duplicating the parse inside section-contract would
violate the single-parser rule):

- U2 — extraction surface (C2):
  - `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
    (D4, D5)
  - `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (D6)
  - `.claude/hooks/tests/heading-only-extraction.test.ts` (T5)

Docs affected: the three instruction files under U3 plus this plan; every
test file above is a consumer doc of the change. No `AREA.md`, schema, or
workflow doc is affected.

## Verification map

### C1 — heading-only heading prop + steps prop pass Gates 12/13; heading value is the heading text alone

- Boundary: `checkBinding` + `resolvePropValues` over an in-test inventory;
  Gate 12/13 CLI invocation on a tmpdir composition.
- Before: `steps#how-it-works@heading` parses to `frag='how-it-works@heading'`
  → `unresolved-ref`; `resolvePropValues` never returns heading-only values.
- After: zero findings; `values.heading === 'How It Works'`.
- Catches: the Korvat defect — heading prop value carrying step text, and
  dual-claim `broken-relation` on ordered steps.
- Proof: T1 in `.claude/hooks/tests/heading-only-ref.test.ts` —
  `bun test --isolate ./.claude/hooks/tests/heading-only-ref.test.ts`.
  Size: seconds. Rerun: any edit to the resolver or candidate-binding.
- Red shown: yes (natural + E1), output below.

### C2 — real extraction of a process-steps section separates heading and steps; coverage and extracted-entry check pass

- Boundary: real `extract-template-family.ts` → `verify-composition-coverage.js`
  → `check-extracted-entries.js` over a tmpdir mini-fixture (writer page
  with `<!-- section: process -->` + H2 + ordered steps; template
  composition binding `heading: {ref: 'process#how-it-works@heading'}`,
  `steps: {ref: 'process#how-it-works'}`, `shown: ['heading','steps']`).
- Before: extraction halts `SECTION_FIELD_EMPTY … shown:heading`
  (`field-heading` unit absent; `@heading` frag unparseable); extracted
  entry has no `heading` field.
- After: `entry.heading === 'How It Works'`, `entry.steps` has 3 records;
  coverage exits 0; `check-extracted-entries` exits 0.
- Catches: shipped heading value duplicating step text; missing-field
  halts; audit gaps.
- Proof: T5 in `.claude/hooks/tests/heading-only-extraction.test.ts` —
  `bun test --isolate ./.claude/hooks/tests/heading-only-extraction.test.ts`.
  Size: seconds. Rerun: edits to section-contract, extract-template-family,
  or the resolver.
- Red shown: yes (natural), output below.

### C3 — plain heading refs, label-role headings and single-prop slice bindings resolve as before

- Boundary: `resolveRefTargets`/`resolvePropValue` units returned for
  `src#slug`, `src#h3`, `src` on normal and `landingCopy` inventories.
- Before/after: identical resolved id sets and joined values.
- Catches: a shared-resolver change widening or narrowing existing slices
  (silent writer-copy value changes — the rejected 3b path).
- Proof: T2 + parse-shape assertions in T1 of
  `heading-only-ref.test.ts`, same command as C1. Size: seconds.
  Rerun: resolver or `parseRef` edits.
- Red shown: yes (E1), output below.

### C4 — heading-only ref to a non-heading or duplicate heading is unresolved; unique H2 on a shared source passes N:1

- Boundary: `checkBinding` findings for `src#paragraph-1@heading`,
  `src#dup@heading` (two same-slug headings), `src#missing@heading`, and
  `shared#how-it-works@heading` with a sibling claiming a disjoint H3
  slice of `shared`.
- Before: `@heading` frags are plain text → `unresolved-ref` today by
  accident of unparse; the N:1 unique-H2 case fails `uniqueH3Match`.
- After: bad targets emit `unresolved-ref` naming the ref as written;
  unique-H2 shared case emits zero n1/unresolved findings.
- Catches: the form silently resolving non-headings or ambiguous headings;
  N:1 lock rejecting legitimate unique-H2 heading binds.
- Proof: T3–T4 in `heading-only-ref.test.ts`, same command as C1.
  Size: seconds. Rerun: resolver or N:1 check edits.
- Red shown: yes (E1), output below.

### C5 — candidate-binding contract and page/template composition instructions state the form and its use

- Boundary: the three instruction files' text.
- Before: no `@heading` token anywhere in the skill docs.
- After: each file states the exact form `<source-id>#<slug>@heading`
  and its use for a heading bound beside its own steps or rows.
- Catches: composers continuing to bind heading + steps over one source
  and shipping duplicated text.
- Proof: T6 in `.claude/hooks/tests/heading-only-instructions.test.ts` —
  `bun test --isolate ./.claude/hooks/tests/heading-only-instructions.test.ts`.
  Size: seconds. Rerun: doc edits.
- Red shown: yes (natural), output below.

## Check runs and red evidence

- `check c1-c4-resolver: 1 implementation/check-c1-c4-resolver-1793873790382-3226896.log`
  — pre-change run of `bun test --isolate ./.claude/hooks/tests/heading-only-ref.test.ts`, 5 pass / 5 fail.
  Red as required: `parseRef` returns `frag: 'how-it-works@heading'` (no `headingOnly`);
  C1 checkBinding emits `unresolved-ref steps#how-it-works@heading` + `blank-shown heading`;
  Gate-12 CLI emits `unresolved-ref process#how-it-works@heading` + `blank-shown heading`;
  N:1 unique-H2 emits `n1-unresolved shared#how-it-works@heading`. The two C4 guard
  cases pass incidentally (frag unparseable -> unresolved) and are proven by E1.
  C3 plain-ref, label-role and bare-source cases pass (unchanged behavior).
- `check c2-extraction: 1 implementation/check-c2-extraction-1793873794442-3227163.log`
  — pre-change run of `bun test --isolate ./.claude/hooks/tests/heading-only-extraction.test.ts`,
  1 pass / 2 fail. Red: real extraction halts
  `HALT: SECTION_FIELD_EMPTY: service-a/process:shown:heading`; the
  heading-field boundary case reports `{role: shown, field: heading}`.
- `check c5-instructions: 1 implementation/check-c5-instructions-1793873812633-3237346.log`
  — pre-change run, 0 pass / 4 fail: none of the three instruction files
  contains `@heading`.

Violation runs (temporary edits on top of the real code, all reverted):

- `check e1-resolver-ignores-form: 1 implementation/check-e1-resolver-ignores-form-1793873932684-3380966.log`
  — `resolveRefTargets` without the `headingOnly` branch: 4 pass / 6 fail.
  C1 emits `broken-relation` on the dual-claimed steps and the heading value
  carries step text; the non-heading and duplicate-target guards stop
  reporting `unresolved-ref`; the N:1 case collides
  (`shared#slice-two also claimed by slice-two`). Proves D2 and the C4
  conditions.
- `check e3-no-slice-expansion: 1 implementation/check-e3-no-slice-expansion-1793873963171-3404849.log`
  — container expansion dropped: 3 pass / 7 fail. Plain `src#slug` resolves
  to `['steps#how-it-works']` alone and the label-slice resolves only the
  heading unit — the C3 regression the plan locks against.
- `check e4-form-dropped: 1 implementation/check-e4-form-dropped-1793873977878-3414786.log`
  — `propTargetedProps` remap without `@heading` retained: the non-heading
  `title` field resolves the remapped ref plainly, so the boundary test's
  expected `field: title` error is absent. Proves D5's form-retained rule.
- `check e5-any-field-heading: 1 implementation/check-e5-any-field-heading-1793873984884-3419491.log`
  — `entryInventory` emitting every field as a heading unit: the
  non-heading `title` field satisfies the form (no error reported).
  Proves D4's heading-kind gate.
- `check e6-unconditional-heading: 1 implementation/check-e6-unconditional-heading-1793873995561-3422808.log`
  — `process-steps` emitting `entry.heading` unconditionally:
  `[FAIL] pass-three-families: output src/data/industries/restaurants.json
  differs from expected golden` (stray `heading` on a section with no
  bound or shown heading prop). Proves D6's emit-when-bound gate.

After E1–E6 the product files were reverted to BASE; only the three test
files are committed at this pass. With the planned code applied the runs
above went green locally (13 pass across the two code test files).

## Grant usage

No grants, produces, or env names are configured for this leaf
(`akrogon status` shows none; `env_names: []`). No paid or live launches.

## Notes for review

- D8 teaches `steps` as the plain slice ref because entry inventories have
  no ordered-step units; an ordered-step ref list in `shown` would halt
  extraction `SECTION_FIELD_EMPTY`. A `steps`-shaped array prop bound to a
  plain slice keeps its ref (provenance) and never hits the literal-only
  `props-misfit` shape check — verified in T1/T5.
- D9 limitation: `process-steps` heading field name is fixed as `heading`
  (D6); a differently named heading prop binding would need a follow-up
  record, not a silent rename.
