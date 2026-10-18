# brief-4 — repair U1's propTargetedProps: exempt structural entry keys

Worktree: `/home/ivan/.akrogon/worktrees/framework/shown-prop-coverage-u4`
(created at leaf lane HEAD `79099d4f5` — contains the code, docs and the
fresh recordings.)

## 1. Goal

Repair a defect found by U3's coverage proof. `propTargetedProps` in
`section-contract.js` rewrites every bare `{ref:"<source>"}` on a prop to
`"<source>#field-<prop>"` whenever the entry exposes any copy-field unit for
that source. Structural props — `blocks` above all — can never have a
`field-<prop>` unit (their entry key is in `STRUCTURAL_ENTRY_KEYS`), so the
real recorded composition's `blocks:{ref:["intro","detail"]}` resolves to
nothing and coverage reports `SECTION_FIELD_EMPTY:...:shown:blocks`.

The targeting intent is narrower: a bare ref on a prop targets that prop's
own `field-<prop>` unit only when the entry is field-carrying AND the prop
is a copy field, i.e. not a structural entry key.

## 2. Numbered acceptance criteria

1. `propTargetedProps` rewrites a bare ref `source` to `source#field-<prop>`
   only when: `fieldSources.has(source)` AND `<prop>` is not in
   `STRUCTURAL_ENTRY_KEYS`. A `ref` list rewrites each bare element by the
   same rule; `ref`s with `#frag` are untouched.
2. `bun run test:section-required-fields` exits 0 (24 fixtures, including
   the `pass-custom-shown-*`/`fail-custom-shown-*` leaf cases and the
   `fail-custom-hero-*`/`fail-custom-cta-*` per-field cases).
3. `bun run test:composition-rules`, `bun run test:extract-template-family`,
   `bun run test:check-extracted-entries` all exit 0.
4. Coverage over U3's scratch layout drops the 3 `shown:blocks` violations:
   run `node .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js
   --project-path .temp/shown-prop-coverage/scratch/project
   --composition-maps-path .temp/shown-prop-coverage/scratch/composition-maps
   --component-library-path .claude/hooks/tests/fixtures/composition-spine/family/component-library
   --component-root .claude/skills/../.claude/hooks/tests/fixtures/composition-spine/family/component-library`
   — rebuild the scratch under YOUR worktree's `.temp/` first (copy from
   `/home/ivan/.akrogon/worktrees/framework/shown-prop-coverage-u3/.temp/shown-prop-coverage/scratch`
   if still present, else re-assemble per the layout: composition-maps/
   templates/service.json ← recordings/stage-2/output/templates/service.json;
   project/src/data/services/{plumbing,drain-cleaning}.json ← recordings/
   stage-6/output/page-data/services/; project/src/pages/services/[...slug].astro
   ← recordings/stage-10/output/site/src/pages/services/[...slug].astro;
   project/public/ ← family/public/). Expected residual output: exactly 4
   image-wiring violations (`image alias must equal images[0]...`,
   `images[0].slot`, `images[0].source`, `IMAGE_PROP_ASSET_MISSING`) — all
   baseline-red and out of scope; the three `shown:blocks` lines must be
   GONE.
5. `bun test ./.claude/hooks/tests/composition-spine.test.ts` still 89 pass.
6. One commit `fix(section-contract): structural props keep source-wide ref
   resolution` naming the defect and the rule change.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
  — `STRUCTURAL_ENTRY_KEYS`, `entryInventory`, `propTargetedProps`,
  `shownFieldErrors` (~lines 189–262).
- The U3 worker report you are repairing is summarized in this brief's §1;
  the captured composition is at
  `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json`
  (`service-body` binds `blocks:{ref:["intro","detail"]}`,
  `shown:["blocks"]`; `trust-stats` binds `stats`; `cta` binds
  `headline/body/ctaText/ctaHref`).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
only, plus your scratch dir under `.temp/`.

Chunks that must land first: none — all prior work is in this worktree's
HEAD.

Exact change: inside `propTargetedProps`'s `bound.refs.map`, the rewrite
condition becomes per-prop:

```js
if (frag !== null || !fieldSources.has(source) || STRUCTURAL_ENTRY_KEYS.has(prop)) return ref;
return source + '#field-' + prop;
```

Update the function's comment so it records the structural exemption
(structural props resolve source-wide: `blocks` resolves through block
units).

## 5. Do-not, reasons and exceptions

- No test, fixture or recording edits. Reason: workers edit no tests; the
  existing fixtures encode the per-field intent this repair preserves.
- Do not extend targeting to props that carry no `field-<prop>` unit beyond
  this rule (e.g. do not fall back to rewriting when the field unit is
  absent) — the per-source copy-field check is the intent already verified
  by the fixtures. A blank `ctaText` field fails via its `field-ctaText`
  unit; a missing `eyebrow` field also fails the same way because the unit
  is missing → `resolveRefTargets` returns `missing` → value `''` →
  `valueBlank`. If you find a fixture or criterion that contradicts this,
  return a mismatch.
- No doc edits, no other code files. Reason: smallest repair diff.
- Restating: one function, one condition, no test edits; mismatch beats
  improvisation.

## 6. Ordered steps

Advisory size: 1 file + scratch dir, ~10 turns.

1. Read the current `propTargetedProps` and `STRUCTURAL_ENTRY_KEYS`. (AC1)
2. Apply the condition change and comment update. (AC1)
3. `bun run test:section-required-fields`. (AC2)
4. `bun run test:composition-rules`, `bun run test:extract-template-family`,
   `bun run test:check-extracted-entries`. (AC3)
5. Build the scratch project and run the coverage command; confirm the three
   `shown:blocks` violations are gone and only the 4 image violations
   remain. (AC4)
6. `bun test ./.claude/hooks/tests/composition-spine.test.ts`. (AC5)
7. Commit per AC6; write your report file.

## 7. Commands

- `bun run test:section-required-fields`
- `bun run test:composition-rules`
- `bun run test:extract-template-family`
- `bun run test:check-extracted-entries`
- `node .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js
  --project-path <scratch>/project --composition-maps-path
  <scratch>/composition-maps --component-library-path
  .claude/hooks/tests/fixtures/composition-spine/family/component-library
  --component-root .claude/hooks/tests/fixtures/composition-spine/family/component-library`
- `bun test ./.claude/hooks/tests/composition-spine.test.ts`

## 8. Done-when, evidence and report

Done when AC1–AC6 hold. Report must include the coverage command's violation
lines (expected: the 4 image lines only).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
