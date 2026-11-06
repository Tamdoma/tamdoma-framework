# Brief U1: heading-only ref form in the shared resolver and candidate checker

## 1. Goal

Make `<source>#<slug>@heading` resolve the heading unit alone (no nested
units) in the shared binding-resolution library, and make `checkBinding`'s
shared-source N:1 rule accept a unique heading match of any level for
that form. Plan decisions D1, D2, D3. Landed first in the leaf's wave
plan; a later unit (`propTargetedProps` in section-contract.js) consumes
`parseRef`'s `headingOnly` flag, so the parse shape below is a contract
for that unit.

## 2. Acceptance criteria

1. `parseRef('<source>#<slug>@heading')` returns
   `{source: '<source>', frag: '<slug>', headingOnly: true}` — one trailing
   `@heading` stripped from the `#` fragment only. A source string carrying
   `@` with no `#` stays `{source: <as written>, frag: null}`. On all other
   ref forms the result is byte-identical to today: `{source, frag}` with
   `headingOnly` absent (falsy), so every existing `frag` consumer is
   unchanged.
2. `resolveRefTargets` on a headingOnly ref returns the heading unit alone
   when `exact` holds exactly one unit and it `isHeading(...)` —
   `{units: exact, missing: false}`, no container expansion, no row parts.
   Zero matches, a non-heading match, or a multi-unit match return
   `{units: [], missing: true}` — an unresolved ref, never an empty claim.
3. `checkBinding` N:1: a headingOnly ref to a shared source (a source
   also claimed by a sibling binding) passes when the inventory has a
   unique heading of ANY level matching `frag` by slug or localId. A
   dangling headingOnly ref on a shared source reports `n1-unresolved`;
   on an unshared source it reports `unresolved-ref` (the existing
   dangling loop already splits there — no change needed). Plain refs keep
   the existing `uniqueH3Match` H3-only slice check unchanged.
4. Plain refs are untouched: `src#slug` still expands a heading target to
   its slice, `src` claims all source units, and label-role H3 slices
   still resolve.

## 3. Read-first

- `.claude/skills/_shared/libraries/binding-resolution/index.js` —
  `parseRef` (~line 15), `isHeading` (line 11), `resolveRefTargets`
  (~line 29), `resolvePropValues`.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  — `checkBinding` (line ~380), `parseRef` (line ~110), the shared-source
  N:1 `uniqueH3Match` helper (~line 415) and the bound-refs loop below it
  (~line 500).
- `.claude/hooks/tests/heading-only-ref.test.ts` — the planned tests this
  code must turn green (read it; do not edit).
- `.claude/hooks/tests/composition-spine.test.ts` stage 5 — `checkBinding`
  conventions.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit only these):

- `.claude/skills/_shared/libraries/binding-resolution/index.js` (D1, D2)
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  — `checkBinding`'s N:1 region only: the `uniqueH3Match` helper area and
  the `bound.refs` loop that calls it. The rest of this file is owned by
  another leaf (template-anchor-ids); touching unrelated regions conflicts.

No prerequisite chunks; this is a Wave-1 unit. Consumed output downstream:
`parseRef`'s `{source, frag, headingOnly}` shape is consumed verbatim by
`propTargetedProps` in a Wave-2 unit — do not rename or restructure it.

Implementation shape (the plan's locked form):

- `parseRef`: after splitting on the first `#`, check
  `frag.endsWith('@heading')` and return the three-field object; keep the
  existing two-field return for everything else.
- `resolveRefTargets`: destructure `headingOnly`; after the existing
  `exact`/`missing` computation, return the heading unit alone for a
  headingOnly ref (single heading match) before the container-expansion
  `claimed` loop.
- `candidate-binding.js`: add `uniqueHeadingMatch(source, frag)` —
  inventory units with `source_ref === source`, `kind === 'heading'` and
  `slug === frag || localId === frag`, count === 1 — and choose it over
  `uniqueH3Match` when `parseRef(ref).headingOnly` in the bound-refs loop.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A planned test that is wrong or stays red
  once your code is correct is a mismatch returned to A, never fixed here.
- Do not change `resolvePropValues`, `buildInventory`, `uniqueH3Match` for
  plain refs, or any code outside the two owned regions — plain-ref
  behavior is locked (acceptance 4) and sibling leaves own other regions.
- Do not change `headingOnly` to a string/number or add other parse
  fields; Wave-2 and the tests consume the exact boolean flag shape.
- Do not add exports, new files, or fallbacks; `module.exports` already
  lists `parseRef`, `resolveRefTargets`, `isHeading` etc.
- Return a mismatch (conflicting requirement, actual code evidence,
  smallest brief correction) instead of changing scope or an interface;
  the exception is a revised brief from A authorizing that change.

These exclusions exist to keep plain refs byte-identical, to keep the
parse shape as Wave-2's contract, and to stay inside the shared-file
lock; the only exception to any of them is a revised brief from A.

## 6. Ordered steps

1. Edit `binding-resolution/index.js`: `parseRef` `@heading` strip (D1),
   `resolveRefTargets` headingOnly early-return (D2). Criterion: unit
   cases in the planned test — `parseRef` shape, heading-only resolves
   one unit, non-heading/duplicate/missing are unresolved.
2. Edit `candidate-binding.js`: `uniqueHeadingMatch` + N:1 branch (D3).
   Criterion: the unique-H2-on-shared-source case emits zero
   n1/unresolved findings.
3. `bun install --frozen-lockfile --backend=copyfile` in this worktree,
   then run the targeted test command (section 7); expect green.
4. Commit only the two product files with a `feat(heading-only-ref):` or
   equivalent conventional message. No test files in your commit —
  they are already committed on the lane.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Targeted tests (run each through `akrogon run-check`):

- `akrogon run-check --name u1-heading-only-ref -- bun test --isolate ./.claude/hooks/tests/heading-only-ref.test.ts`

No other test command. `akrogon verify` and `checks` belong to A.

## 8. Done-when, evidence and report

Done when the targeted test command exits 0 and your commit holds only
the two product files. Cite the `check <name>: <exit> <path>` line
`akrogon run-check` prints, and read logs back with `akrogon log <path>`.

A worker commit that changes an existing test file matched by the path
rule needs a `Test-Change:` trailer — you own no test files, so none is
expected.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
