# Brief U2: heading-only refs on the extraction surface

## 1. Goal

Make the extraction boundary honor `<source>#<slug>@heading`: extracted
entry inventories emit heading-kind units for top-level heading fields,
`propTargetedProps` remaps a heading-only ref onto the prop's own field
with the form retained, and `process-steps` extraction emits the section
heading only when the composition binds or shows a `heading` prop.
Plan decisions D4, D5, D6. Wave-2 unit: it consumes `parseRef`'s
`{source, frag, headingOnly}` return shape from `binding-resolution`
(already landed on the lane — destructure `headingOnly`, never re-parse).

## 2. Acceptance criteria

1. `entryInventory` emits `kind: 'heading'` units for the top-level entry
   keys `heading`, `headline`, `headingLine1`, `headingLine2` (a
   `HEADING_FIELD_KEYS` set is the pattern the plan names), keeping the
   `field-<key>` localId with no text slug. Every other field stays
   `kind: 'paragraph'`, so a non-heading field never satisfies
   `@heading`.
2. `propTargetedProps` remaps `src#slug@heading` on prop K to
   `src#field-K@heading` when no non-field heading unit's slug matches
   `frag`; when a block heading matches, the ref stays as written and
   resolves that heading unit alone. The `@heading` token is retained on
   the remapped ref so a non-heading `field-K` still dangles.
3. `applyRoleProjection`'s `process-steps` case sets
   `entry.heading = sectionHeading` only when `sectionHeading` is
   non-empty AND the section's binding binds `props.heading` or lists
   `heading` in `shown`; unbound sections keep the steps-only entry —
   golden fixtures for sections with no bound heading stay unchanged.
4. `synthesize`/`auditCoverage` in `check-extracted-entries.js` are not
   touched (plan lock D9) and the golden `pass-three-families` fixture
   output is unchanged (E6 evidence: unconditional emission drifts it).

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
  — `entryInventory` (the field loop pushing `field-<key>` units),
  `propTargetedProps` (the `props[prop] = { ref: ... }` remap mapping
  `ref → fieldId`), `requiredSectionFieldErrors`.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` —
  `applyRoleProjection` signature and its `process-steps` case (~line
  365–410) plus the call site inside the `groups` map (~line 738).
- `.claude/skills/_shared/libraries/binding-resolution/index.js` —
  `parseRef` (returns `{source, frag, headingOnly}`; `headingOnly` is
  `true` or absent) and `resolveRefTargets` (headingOnly resolves only a
  unique heading-kind unit).
- `.claude/hooks/tests/heading-only-extraction.test.ts` — the planned
  tests this code must turn green (read it; do not edit), including the
  tmpdir fixture the real extraction runs against.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit only these):

- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
  (D4: `HEADING_FIELD_KEYS` + kind selection in `entryInventory`'s field
  loop; D5: the `headingOnly` branch inside `propTargetedProps`' remap)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`
  (D6: `applyRoleProjection` gains a `headingWanted: boolean` parameter
  appended to the signature, the `process-steps` case emits
  `entry.heading` behind it, and the call site computes it from
  `section.binding` — `binding.props` has key `heading` or
  `binding.shown` includes `'heading'`)

Prerequisite landed: `parseRef`'s `headingOnly` flag is already on HEAD.
Consuming shape: in `propTargetedProps` use
`const { source, frag, headingOnly } = parseRef(ref)`; the block-heading
precedence check is
`inventory.units.some(u => u.kind === 'heading' && !u.localId.startsWith('field-') && u.source_ref === source && (u.slug === frag || u.localId === frag))`
— return the ref as written when true, else `fieldId + '@heading'`. The
existing non-headingOnly remap logic (`frag === null && ...`) is
unchanged for plain refs.

In `extract-template-family.ts` the call site sits inside
`authority.sources.map(...)`; `section` is in scope. Guard shapes like
the file already does (`section.binding` may be absent; `props` may be
absent; `shown` may be absent) — compute `headingWanted` with safe
checks, no optional-chaining assumptions beyond what the file already
uses.

## 5. Do-not, reasons and exceptions

- Do not edit test files — a red or wrong planned test is a mismatch
  returned to A, never fixed here.
- Do not touch `check-extracted-entries.js`, `verify-composition-coverage.js`,
  or any file outside the two owned paths — D9 locks synthesize/audit and
  sibling leaves own adjacent surfaces.
- Do not emit `entry.heading` unconditionally for `process-steps` —
  golden fixtures (acceptance 4) drift; the emit is gated on the binding.
- Do not give field units a text `slug` — D4 records that a slug would
  collide with the same-text block heading (two exact heading matches
  resolve missing under the resolver contract).
- Return a mismatch (conflicting requirement, actual code evidence,
  smallest brief correction) instead of changing scope or an interface;
  the exception is a revised brief from A authorizing that change.

These exclusions exist to keep the resolver contract's invariants (unique
heading match, missing-never-empty), the golden fixtures stable, and the
owned-path lock; the only exception is a revised brief from A.

## 6. Ordered steps

1. `section-contract.js`: `HEADING_FIELD_KEYS` const + heading/paragraph
   kind in `entryInventory`'s field loop (D4); `headingOnly` remap in
   `propTargetedProps` (D5). Criterion: the two `entry inventory
   boundary` cases in the planned test.
2. `extract-template-family.ts`: signature + `process-steps` case +
   call-site `headingWanted` (D6). Criterion: the real-extraction case
   (`entry.heading === 'How It Works'`, 3 step records, coverage exit 0,
   extracted-entry check exit 0).
3. `bun install --frozen-lockfile --backend=copyfile` in this worktree,
   run the targeted test command (section 7); expect green. Also run
   `bun run test:extract-template-family` to confirm no golden drift —
   it must exit 0 (acceptance 4).
4. Commit only the two product files with a conventional message. No
   test file in your commit — they are already committed on the lane.

Advisory size: 2 files, under 14 turns.

## 7. Commands

- `akrogon run-check --name u2-heading-only-extraction -- bun test --isolate ./.claude/hooks/tests/heading-only-extraction.test.ts`
- `akrogon run-check --name u2-extract-golden -- bun run test:extract-template-family`

No other test command. `akrogon verify` and `checks` belong to A.

## 8. Done-when, evidence and report

Done when both targeted commands exit 0 and your commit holds only the
two product files. Cite the `check <name>: <exit> <path>` lines
`akrogon run-check` prints; `akrogon log <path>` reads them back.

No `Test-Change:` trailer — you own no test files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
