# Brief 5: fragment-ref fallback in propTargetedProps (shown-prop-coverage F6)

## 1. Goal

Repair merge review finding F6. In
`.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`,
`propTargetedProps` leaves `source#frag` refs untouched. After extraction the
synthesized inventory (`entryInventory`) only contains `field-<key>` and
`content-N`/block-heading units, so a documented writer ref such as
`hero#plumbing-repair` or `hero#paragraph-1` resolves to nothing and the shown
prop fails `SECTION_FIELD_EMPTY` even though extraction projected that unit's
value into the prop-named entry field. Make an unresolved fragment ref fall
back to the prop's projected `field-<prop>` unit when that field exists —
mirroring the existing bare-ref rule — while leaving resolved fragment refs
unchanged.

## 2. Acceptance criteria

1. `bun run test:section-content-purity` exits 0; in particular
   `pass-custom-hero-eyebrow-h1-pure-display` (eyebrow `{ref:"hero#plumbing-repair"}`,
   heading `{ref:"hero#paragraph-1"}`, fields `entry.eyebrow`/`entry.heading`,
   `blocks: []`) passes instead of `SECTION_FIELD_EMPTY:homepage/hero:shown:*`.
2. `bun run test:section-required-fields` exits 0: all existing pass-* and
   fail-* fixtures keep their verdicts (blank literal, unbound prop,
   missing-field and rows/block fixtures unchanged).
3. No test file, fixture or expectation is added or changed. The product code
   change is the only diff.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
  — `entryInventory` (~line 185), `propTargetedProps` (~line 231),
  `shownFieldErrors` (~line 255).
- `.claude/skills/_shared/libraries/binding-resolution/index.js` —
  `resolveRefTargets`, `parseRef`, `resolvePropValues`.
- `.claude/skills/dev-build-astro/test/section-content-purity/pass-custom-hero-eyebrow-h1-pure-display/fixture.json`
  — the red case.
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One file owned: `section-contract.js`.

- Add `resolveRefTargets` to the existing destructured require of
  `../../../../_shared/libraries/binding-resolution/index.js`.
- In `propTargetedProps`, inside the `bound.refs.map((ref) => ...)`: parse with
  `parseRef(ref)`. Keep the existing bare-ref (`frag === null`) branch exactly
  as is. For `frag !== null`, resolve `ref` once with
  `resolveRefTargets(ref, inventory)`; if it returns units (`missing` false /
  units non-empty) keep `ref`; if it resolves to nothing, return
  `source + '#field-' + prop` when `fieldIds` has that id, else keep `ref`
  unchanged.
- No signature changes, no edits to `binding-resolution/index.js`,
  `entryInventory`, `shownFieldErrors`, or any other file.

Interfaces used (already imported or to be added):
`resolveRefTargets(ref, inventory) -> { units, missing }`;
`parseRef(ref) -> { source, frag }`; `fieldIds` is the existing
`Set` of `source#field-<key>` ids built at the top of `propTargetedProps`.

## 5. Do-not, reasons and exceptions

- Do not add or edit any test, fixture or expectation — the existing fixture is
  the reproduction and must go green through the product fix alone. If you
  believe a fixture is wrong, return a mismatch with evidence; the exception is
  a revised brief from A.
- Do not change `entryInventory` localId synthesis or the shared resolver
  module — they are verbatim-moved code and other consumers depend on their
  semantics.
- Do not weaken the bare-ref rule or blank detection — fail fixtures must keep
  failing.
- Do not touch `blocks` units, heading units, or row-part logic.
- Return a mismatch with evidence instead of widening scope or interfaces; the
  exception is a revised brief from A. Restated: no test edits, no shared-module
  edits, no scope growth without a revised brief.

## 6. Ordered steps

1. Read `section-contract.js` and `binding-resolution/index.js`; confirm the
   current `propTargetedProps` map leaves `frag !== null` refs untouched.
   (Criteria 1.)
2. Install deps if `node_modules` is absent:
   `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
3. Optional red check (already proven red by A on the lane):
   `akrogon run-check --name 'w5-section-content-purity-pre' -- bun run test:section-content-purity`
4. Apply the one-function edit plus the require change. (Criteria 1, 2.)
5. Run the two targeted commands in section 7 and confirm both exit 0.
6. Commit the product edit alone with a message naming F6; no Test-Change
   trailer is needed (no test-path file changes).

Advisory size: about 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name 'w5-section-content-purity' -- bun run test:section-content-purity`
- `akrogon run-check --name 'w5-section-required-fields' -- bun run test:section-required-fields`

Keep output via those `akrogon run-check` calls and cite the printed
`check <label>: <exit> <path>` lines; read logs back with `akrogon log <path>`.

## 8. Done-when, evidence and report

Both commands exit 0 on the committed head; the diff is confined to
`section-contract.js`; the report names the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
