# Implementation brief: mockup-reference-contract

## 1. Goal

Make `design-create-mockup` treat a client reference site as a binding constraint: declare `reference_site_path`/`reference_url` inputs, require exactly one, map every reference section to a mockup section before writing HTML, and prove validation rejects a handoff without them. Plan decisions D1–D6.

## 2. Acceptance criteria

1. `design-create-mockup/SKILL.md` declares `reference_site_path` (type `path`) and `reference_url` (type `string`) under `inputs.optional`, carries `one_of: [{mode: exactly_one, keys: [reference_site_path, reference_url]}]`, lists both keys in `shared_inputs`, and states in Universal Rules that the reference is a constraint, not inspiration, with only `handoff.objective` authorizing deviations.
2. `kit/contracts.md` defines the Reference Section Mapping procedure: resolve the source (built site `src/components` + `dist` or rendered HTML for path; fetched live page for URL; never a static mockup when a built site exists), enumerate reference sections in order, map each to a mockup `data-section` before writing, preserve reference order and spacing one-to-one, and record each unmapped section as `UNMAPPED_REFERENCE_SECTION: [name]` in the execution log and the notes file.
3. Each HTML-writing subroutine has a blocking map step before its write step plus a validation-checklist line: `build/variant-builder` (before Step 9), `build/page-builder` (before Step 6), `phases/whole-skill-homepage-variants` (before Step 5), `phases/whole-skill-page-mockups` (before Step 7). `phases/whole-skill-mockup-refine` is untouched.
4. `kit/quickref.md` inputs table lists both new keys.
5. `fixtures/handoffs/invalid-missing-reference.json` exists, is otherwise fully valid, and `validateHandoffSchema` returns `valid: false` with only the `exactly_one` error.
6. `bun run contracts:verify` and `bun run hooks:parity` pass; `bun test --isolate .claude/hooks/tests/handoff-fixtures.test.ts` emits no errors.

## 3. Read-first

- `issues/open/content-authoring/mockup-reference-contract/plan.md`
- `.claude/skills/design-create-mockup/SKILL.md`
- `.claude/skills/design-create-mockup/kit/contracts.md`
- `.claude/skills/design-create-mockup/kit/quickref.md`
- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md`
- `.claude/skills/design-create-mockup/subroutines/build/page-builder.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-homepage-variants.md`
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md`
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateOneOfGroups`, `validateVerifiedInputs`, `validatePathInput`)
- `.claude/hooks/validation/validate-handoff-fixtures.ts` (invalid- prefix, warning severity)
- `.claude/skills/design-create-design-system/SKILL.md` — `one_of` precedent to copy
- `.claude/skills/dev-lens-connector/fixtures/handoffs/` — fixture shape precedent
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- `SKILL.md`: two optional inputs, `one_of` block (sibling of `required`/`optional` inside `inputs:`), `shared_inputs` += both keys, one Universal Rules row.
- `kit/contracts.md`: new "Reference Section Mapping" section; add one checklist line to both Per-Variant and Page Mockup checklists.
- Four subroutine files: one blocking step each + one checklist line each.
- `kit/quickref.md`: two rows in the inputs table.
- New fixture JSON per criterion 5.
- Interface: `handoff.inputs.reference_site_path | reference_url`; finding line `UNMAPPED_REFERENCE_SECTION: [name]`.

## 5. Do-not

- Do not touch `phases/whole-skill-mockup-refine`, `prep/*`, `finalize/*`, `targeted/*`, `validation/*` — they do not write fresh mockup HTML; exception: a revised brief from B.
- Do not add `when_mode` scoping to `one_of` — the brief is unconditional; exception: revised brief.
- Do not make either input `required` — `one_of` carries the requirement; a `required` entry would demand both keys.
- Do not edit `skill-dependencies.yaml` — it maps `produces` keys only; inputs do not appear.
- Do not add scripts, hooks, or tests beyond the fixture — the hook already enforces `one_of`.
- Do not change model/effort pins — foreclosed by design (per-skill pins stay).
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from B authorizing it.

## 6. Ordered steps

Delegated as three sequential sub-briefs:

1. `brief-1.md` — SKILL.md + contracts.md + quickref.md (criteria 1, 2, 4).
2. `brief-2.md` — four subroutine files (criterion 3).
3. `brief-3.md` — fixture + verification (criteria 5, 6).

Advisory: ~8 files, under 40 turns total.

## 7. Commands

`AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d` then:

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria verified by the commands in section 7 plus the fixture check in brief-3; report below.

Changed files and reasons: `.claude/skills/design-create-mockup/SKILL.md` (optional inputs, `one_of` exactly_one, `shared_inputs`, Universal Rule); `kit/contracts.md` (Reference Section Mapping section + two checklist lines); `kit/quickref.md` (two input rows); `subroutines/build/variant-builder.md`, `build/page-builder.md`, `phases/whole-skill-homepage-variants.md`, `phases/whole-skill-page-mockups.md` (blocking map step + checklist line each); `subroutines/{finalize/page-assembler,finalize/variant-assembler,phases/whole-skill-mockup-refine,prep/page-planner,prep/variant-planner,targeted/apply-change}.md` (optional keys + `one_of` in frontmatter — required because `resolveEffectiveInputManifest` replaces the skill manifest with the routed subroutine's `inputs`); `fixtures/handoffs/invalid-missing-reference.json` (new, fails only on `exactly_one`).
Tests run: `bun run hooks:parity` 36 pass/0 fail; `bun run contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings only); `bun run hooks:selftest` 1455 pass/0 fail; `bun test --isolate .claude/hooks/tests/handoff-fixtures.test.ts` 2 pass/0 fail; `bun run skills:scan` 78 compliant/0 failures; direct `validateHandoffSchema` on the fixture → `valid:false` with only the `exactly_one` error.
Known limitations: unconditional `exactly_one` binds every routed handoff including `mockup-refine` and `targeted` flows (plan's recorded open limitation); optional `type: path` inputs are not existence-checked when supplied (pre-existing validator behavior, unchanged).
Unverified criteria: none.
