# brief-1 — U1: binding-resolution shown coverage (plan D1+D2+D3+D4)

Worktree: `/home/ivan/.akrogon/worktrees/framework/shown-prop-coverage-u1`

## 1. Goal

Implement plan decisions D1–D4: `section-contract.js`'s `shownFieldErrors`
stops reading `entry[field]` and instead resolves every `binding.shown` prop
through the same resolver `candidate-binding.js` `blank-shown` uses; the
resolver set moves into a shared library so `dev-build-astro` imports it
without a fragile cross-skill path. `extract-template-family.ts`'s
`checkRequiredFields` delegates to `requiredSectionFieldErrors` so extraction
halts identically to gate 11. Criterion source: brief done-criteria 1 and 2.

## 2. Numbered acceptance criteria

1. `bun run test:section-required-fields` exits 0 with every fixture PASS,
   including `pass-custom-shown-literal`, `pass-custom-shown-ref-blocks`,
   `pass-template-shown-ref-entry` (red before this change) and
   `fail-custom-shown-blank-literal`, `fail-custom-shown-unbound`.
2. `bun run test:composition-rules` exits 0 including `shown-unbound-negative`.
3. `bun run test:check-extracted-entries`, `bun run test:extract-template-family`,
   `bun run test:action-check`, `bun run test:hero-check` all exit 0 (no
   consumer of `candidate-binding.js` regresses).
4. `bun test .claude/hooks/tests/composition-spine.test.ts` exits 0 (it
   imports `buildInventory`/`checkBinding`/`loadComponentProps` from
   `candidate-binding.js`).
5. `shownFieldErrors` contains no `entry[field]` lookup for shown props; a
   `binding.shown` prop absent from `binding.props` still emits
   `{ role: 'shown', field }`.

## 3. Read-first list

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  (helpers at ~lines 159, 413–460, 552–605, 1126–1140; exports at end;
  `blank-shown` at ~lines 942–957).
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
  (lines ~170–215: `normalizeRequiredFieldValue`, `shownFieldErrors`,
  `requiredSectionFieldErrors`, `validateRequiredSectionFields`,
  `propsOnlyFieldErrors`; `module.exports` at file end).
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`
  (line ~49 destructure of `sectionContract`; `checkRequiredFields` at ~580;
  call site at ~768 and the props-only `propsOnlyFieldErrors` halt at ~735).
- `.claude/skills/_shared/libraries/component-loader/index.js` — the precedent
  for the shared-library move.
- `.claude/skills/dev-build-astro/scripts/lib/composition/n1-source.js` —
  exports `slugifyN1Heading`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- NEW `.claude/skills/_shared/libraries/binding-resolution/index.js`
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`

Chunks that must land first: none (wave 1). Shared test resource: none.
Consumed by: nothing else in this leaf's waves.

Changes:

a) `binding-resolution/index.js` (CommonJS): move these functions verbatim
   from `candidate-binding.js`: `isHeading`, `parseRef`, `resolveRefTargets`,
   `propBinding`, `bindingPropsOf`, `valueBlank`, `resolvePropValue`,
   `resolvePropValues`. Export all eight via `module.exports` (same names).
   They are pure (no fs/babel/file-local constants) — confirm before moving;
   if any file-local constant they reference exists, move it too.

b) `candidate-binding.js`: delete the moved function bodies; require the
   shared module and re-export so `module.exports` stays exactly
   `{ buildInventory, checkBinding, isLandingCopyMarkdown, loadComponentProps,
   resolvePropValues, normalizeRouteValue }`. Internal call sites
   (`resolvePropValue`, `resolveRefTargets`, `propBinding`, `bindingPropsOf`,
   `valueBlank`, `parseRef`, `isHeading`) use the imported names.

c) `section-contract.js`:
   - `require` `{ resolvePropValues, valueBlank }` from
     `'../../../../_shared/libraries/binding-resolution/index.js'` (verify the
     relative depth: file is at
     `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`;
     precedent `candidate-binding.js` reaches `_shared` via `../../../_shared/...`
     from `scripts/lib/` — count yours).
   - `require { slugifyN1Heading }` from `'./n1-source.js'` (same folder).
   - New file-local `entryInventory(section, entry)` returning
     `{ sources, units }`:
     * `sources` = `Array.isArray(section && section.binding && section.binding.sources) ? section.binding.sources : []`.
     * For EVERY source in `sources`, emit units built from `entry`:
       - one unit per `entry.blocks[]` block: heading unit when
         `block.heading` is a non-blank string (`kind:'heading'`,
         `localId = slugifyN1Heading(block.heading)`, `slug = same`,
         `id = source + '#' + localId`, `text = block.heading`,
         `source_ref = source`), plus one content unit (`kind:'paragraph'`,
         `localId` unique non-heading fallback e.g. `'content-' + idx`,
         `id = source + '#' + that localId`, `text = block.content`,
         `container = heading id when a heading unit exists`,
         `source_ref = source`);
       - one unit per non-structural entry key (skip `sectionId`,
         `parseStatus`, `component`, `sourceRawKey`, `blocks`, `meta`):
         `kind:'paragraph'`, `localId = 'field-' + key`, `id` unique,
         `text = normalizeRequiredFieldValue(entry[key])`,
         `source_ref = source`.
   - `shownFieldErrors` becomes:
       `const binding = section && section.binding;
        const shown = binding && Array.isArray(binding.shown) ? binding.shown : [];
        if (shown.length === 0) return [];
        const inventory = entryInventory(section, entry);
        const { values } = resolvePropValues(binding, inventory, {});
        return shown
          .filter((field) => !Object.prototype.hasOwnProperty.call(values, field) || valueBlank(values[field]))
          .map((field) => ({ role: 'shown', field }));`
     (a `binding.shown` prop absent from `binding.props` is absent from
     `values`, matching `checkBinding`'s `blank-shown` `!hasOwnProperty ||
     valueBlank` semantics).
   - Add `requiredSectionFieldErrors` and `addRequiredSectionFieldErrors` (the
     latter exists as the `validateRequiredSectionFields` body driver only if
     already present — check; export `requiredSectionFieldErrors` at minimum)
     to `module.exports` without removing existing exports.

d) `extract-template-family.ts`:
   - Extend the `sectionContract` destructure with `requiredSectionFieldErrors`
     typed `(section: CompositionSection, entry: Record<string, unknown>) =>
     Array<{ role: string; field: string }>`.
   - `checkRequiredFields(roles, shown, entry, cid, slug)` keeps its signature;
     body becomes `const errors = requiredSectionFieldErrors(section, entry);
     if (errors.length > 0) halt('SECTION_FIELD_EMPTY', `${slug}/${cid}:${errors.map(({role,field}) => `${role}:${field}`).join(', ')}`);`
     — match the props-only halt format at line ~735. The function needs the
     `section` object: change signature to `checkRequiredFields(section,
     entry, cid, slug)` and update the single call site at ~768
     (`checkRequiredFields(section, entry, cid, page.slug)`).

## 5. Do-not, reasons and exceptions

- No edits to test files, fixtures, `verify-*` scripts, `check-extracted-entries.js`,
  `check-candidate-bindings.js`, `action-check.js`, `hero-check.js`, or any doc.
  Reason: tests and other consumers are A's/unchanged surfaces; exceptions:
  none — if a shared export is missing, fix it in the owned files.
- No `binding.shown` top-level duplication or `entry` writes. Reason: the
  rejected alternative in the brief (two authorities).
- If the move set is not pure (finds a file-local dependency), return a
  mismatch naming it and the smallest brief correction instead of improvising.
- Restating: code files above only; mismatch beats scope drift; a revised
  brief from A is the only authorization for interface changes.

## 6. Ordered steps

Advisory size: ~4 files, ~20 turns.

1. Read `candidate-binding.js` helper bodies; create
   `binding-resolution/index.js` with the eight functions and exports.
   (AC4 support)
2. Rewire `candidate-binding.js`; run `bun run test:action-check` and
   `bun test .claude/hooks/tests/composition-spine.test.ts` — green proves the
   move is behavior-identical. (AC3, AC4)
3. Edit `section-contract.js` per (c); run
   `bun run test:section-required-fields` — the three pass-* fixtures go
   green, fail-* stay green. (AC1)
4. Run `bun run test:composition-rules` — `shown-unbound-negative` keeps its
   `SECTION_FIELD_EMPTY` halt through the new path. (AC2)
5. Edit `extract-template-family.ts` per (d); run
   `bun run test:extract-template-family` and
   `bun run test:check-extracted-entries`. (AC3)
6. `bun run test:hero-check` for completeness. (AC3)
7. Commit ONE commit `feat(section-contract): binding-resolved shown coverage`
   listing each file changed and why.

## 7. Commands

Run inside the worktree; keep output through
`akrogon run-check --name <label> -- <cmd>` when it resolves, otherwise run
the command directly and record output in your report file:

- `bun run test:section-required-fields`
- `bun run test:composition-rules`
- `bun run test:check-extracted-entries`
- `bun run test:extract-template-family`
- `bun run test:action-check`
- `bun run test:hero-check`
- `bun test .claude/hooks/tests/composition-spine.test.ts`

No `akrogon verify`, no other suite.

## 8. Done-when, evidence and report

Done when all seven commands exit 0 on the worktree and the commit exists.
Commit message: no `Test-Change` trailers needed (no test file touched).
Paste command results in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
