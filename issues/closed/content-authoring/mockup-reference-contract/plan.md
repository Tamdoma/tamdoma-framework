# Plan: mockup-reference-contract

Debate off (`debate: 'no'`); synthesized directly from brief.md and design.md.

## Decisions

- **D1 — Inputs**: Add `reference_site_path` (type `path`) and `reference_url` (type `string`) to `inputs.optional` in `design-create-mockup/SKILL.md`, plus `one_of: [{ mode: exactly_one, keys: [reference_site_path, reference_url], description: "Provide exactly one reference site source: reference_site_path OR reference_url" }]`. `exactly_one` over `any_of`: one reference source, no both-supplied precedence rule. Unconditional (no `when_mode`): the brief states the reference is a constraint with no mode carve-out. Both keys must be declared in `inputs.optional` or the manifest itself is malformed (`validate-handoff-schema.ts:552`).
- **D2 — Constraint rule**: Add a Universal Rule row in SKILL.md: "Reference site is a constraint — the reference site's section inventory and order bind the mockup; it is not inspiration. Only `handoff.objective` may authorize deviations." (A52.) Add both keys to `shared_inputs` (same for all parallel variants).
- **D3 — Mapping procedure, single definition**: Add a "Reference Section Mapping" section to `kit/contracts.md` (the skill's canonical contract doc, already referenced by both build subroutines): resolve the reference source (`reference_site_path` → built site `src/components` + `dist` or rendered HTML; `reference_url` → fetched live page; when a built site exists, point at it, never at a static mockup — A53), enumerate its section inventory in order, map every reference section to a mockup `data-section` before writing HTML, preserve reference section order and spacing treatment one-to-one (A54), and record each unmapped reference section as a finding `UNMAPPED_REFERENCE_SECTION: [name]` in the execution log and the notes file (`_mockup-notes.md` / `_page-mockup-notes.md`).
- **D4 — Wiring**: Insert a "Map Reference Sections (BLOCKING)" step before the HTML-writing step in each of the four surfaces that write mockup HTML: `build/variant-builder` (before Step 9), `build/page-builder` (before Step 6), `phases/whole-skill-homepage-variants` (before Step 5), `phases/whole-skill-page-mockups` (before Step 7). Each step names the contracts.md section and adds a checklist line to that file's validation block. `phases/whole-skill-mockup-refine` is excluded: it edits existing HTML and preserves the base variant's section inventory.
- **D5 — Fixture**: Create `.claude/skills/design-create-mockup/fixtures/handoffs/invalid-missing-reference.json`: `$schema: handoff-v1`, `skill: design-create-mockup`, `mode: direct`, non-empty `objective`, `inputs.pages: ["homepage"]`, `inputs.content_path` → `test/refine-fixtures/two-round-baseline/content` (exists), `inputs.output_path` and `inputs.design_system_path` → existing dirs, `outputs.log_path` + `outputs.deliverable_dir` present, `verified_inputs` listing all required `type: path` inputs, `user_confirmation.proceed: true`. No reference keys → validation fails only on the `one_of` error. Non-Lens/activate-partner skills emit warnings, not errors, in `scanLiveHandoffFixtures`, so the fixture is safe for `hooks:selftest`.
- **D6 — quickref**: Add the two input rows to `kit/quickref.md`'s inputs table (the skill's own input doc; keeps it truthful).

## Read-first

- `.claude/skills/design-create-mockup/SKILL.md` — frontmatter `inputs`, `one_of`, `shared_inputs`, Universal Rules
- `.claude/skills/design-create-mockup/kit/contracts.md` — canonical checklists; new mapping section lands here
- `.claude/skills/design-create-mockup/subroutines/build/variant-builder.md` — Step 9 writes HTML
- `.claude/skills/design-create-mockup/subroutines/build/page-builder.md` — Step 6 writes HTML
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-homepage-variants.md` — Step 5 writes HTML
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-page-mockups.md` — Step 7 writes HTML
- `.claude/skills/design-create-mockup/kit/quickref.md` — inputs table
- `.claude/hooks/validation/validate-handoff-schema.ts` — `one_of` semantics (any_of/exactly_one), verified_inputs, path-existence rules
- `.claude/hooks/validation/validate-handoff-fixtures.ts` — `invalid-` prefix convention, warning severity for this skill
- `.claude/skills/design-create-design-system/SKILL.md` — working `one_of` precedent
- `.claude/skills/dev-lens-connector/fixtures/handoffs/` — fixture shape precedent
- `learnings/LESSONS.md` — verbatim-assertion and criterion-scope lessons

## Interfaces

- `handoff.inputs.reference_site_path` / `reference_url` — consumed by the four HTML-writing subroutines via `master_handoff_path` / `$ARGUMENTS`; enforced by `validateOneOfGroups` at handoff validation.
- `UNMAPPED_REFERENCE_SECTION: [name]` — finding line in execution log and notes file.

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `.claude/skills/design-create-mockup/SKILL.md` | `inputs.optional` gains `reference_site_path` (path) + `reference_url` (string); `one_of` exactly_one group added; Universal Rule row states reference is constraint not inspiration; both keys in `shared_inputs` |
| 2 | `.claude/skills/design-create-mockup/kit/contracts.md` | New "Reference Section Mapping" section per D3 |
| 3 | `subroutines/build/variant-builder.md` | Blocking map step before Step 9 + checklist line |
| 4 | `subroutines/build/page-builder.md` | Blocking map step before Step 6 + checklist line |
| 5 | `subroutines/phases/whole-skill-homepage-variants.md` | Blocking map step before Step 5 + checklist line |
| 6 | `subroutines/phases/whole-skill-page-mockups.md` | Blocking map step before Step 7 + checklist line |
| 7 | `kit/quickref.md` | Two input rows added |
| 8 | `fixtures/handoffs/invalid-missing-reference.json` | Created per D5; fails validation only on `one_of` |

## Verification

1. `bun run contracts:verify` — skill frontmatter findings clean (done-criterion 3, `checks.test` half).
2. `bun run hooks:parity` — `checks.test` other half.
3. `bun test --isolate .claude/hooks/tests/handoff-fixtures.test.ts` — live fixture scan emits no errors; the new fixture produces the expected `one_of` warning, not an unexpected-valid finding.
4. Direct check: `bun -e` calling `validateHandoffSchema` on the fixture JSON → `valid: false` with the `exactly_one` error and no other errors.
5. `bun run skills:scan` — SKILL.md shape stays compliant.

## Open limitation

The unconditional `exactly_one` means every `design-create-mockup` handoff — including `mockup-refine` and `targeted` routes — must carry a reference source. The brief mandates this; if refine flows legitimately run without a reference, a `when_mode` carve-out is a follow-up, not this leaf.
