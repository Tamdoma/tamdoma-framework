# Sub-brief 3: subroutine manifest parity + invalid fixture + verification

## 1. Goal

Prove a `design-create-mockup` handoff without a reference source fails validation (plan D5, done-criterion 3). Rebased on worker evidence: `resolveEffectiveInputManifest` (`validate-handoff-schema.ts:1160`) replaces the skill manifest with each routed subroutine's frontmatter `inputs`, so the skill-level `one_of` never evaluates on routed handoffs. Every subroutine manifest that declares `inputs` must carry the same constraint.

## 2. Acceptance criteria

1. Every `design-create-mockup` subroutine file whose frontmatter declares `inputs` gains (a) `reference_site_path` (`type: path`) and `reference_url` (`type: string`) entries under `inputs.optional` — creating `optional:` if absent — and (b) `one_of: [{mode: exactly_one, keys: [reference_site_path, reference_url], description: "Provide exactly one reference site source: reference_site_path OR reference_url"}]` inside `inputs:`. The eight files: `subroutines/finalize/page-assembler.md`, `subroutines/finalize/variant-assembler.md`, `subroutines/phases/whole-skill-homepage-variants.md`, `subroutines/phases/whole-skill-mockup-refine.md`, `subroutines/phases/whole-skill-page-mockups.md`, `subroutines/prep/page-planner.md`, `subroutines/prep/variant-planner.md`, `subroutines/targeted/apply-change.md`. (`build/*` and `validation/*` declare no `inputs`; they fall back to the skill manifest, which already carries the group.) Descriptions may be one line each; keep each file's existing frontmatter style.
2. `.claude/skills/design-create-mockup/fixtures/handoffs/invalid-missing-reference.json` exists with: `$schema: handoff-v1`, unique `id`, `skill: design-create-mockup`, `mode: direct`, non-empty `objective`, `inputs.pages: ["homepage"]`, `inputs.content_path` = `.claude/skills/design-create-mockup/test/refine-fixtures/two-round-baseline/content` (exists on disk), `inputs.output_path` and `inputs.design_system_path` = existing dirs, `outputs.log_path` and `outputs.deliverable_dir` present, `verified_inputs` listing every required `type: path` input the effective manifest demands, `user_confirmation.proceed: true`, and NO `reference_site_path`/`reference_url`. (The file already exists from the previous pass — keep it if it satisfies this.)
3. Direct check shows the fixture fails ONLY on the `one_of` group: run `bun -e 'import { createHandoffValidationContext, validateHandoffSchema } from "./.claude/hooks/validation/validate-handoff-schema.ts"; import fs from "fs"; const h = JSON.parse(fs.readFileSync(".claude/skills/design-create-mockup/fixtures/handoffs/invalid-missing-reference.json","utf8")); const r = validateHandoffSchema(h, "design-create-mockup", createHandoffValidationContext()); console.log(JSON.stringify(r, null, 2));'` — `valid` must be `false` and every error must be the `exactly_one` group error (duplicate identical errors from merged manifests are acceptable; unrelated errors are not — fix the fixture until clean).
4. `bun test --isolate .claude/hooks/tests/handoff-fixtures.test.ts` passes with no error-severity findings (this skill's findings are warnings).

## 3. Read-first

- `issues/open/content-authoring/mockup-reference-contract/plan.md`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` (~line 1160), `validateOneOfGroups`, `validateVerifiedInputs`, `validateManifestStructure` (one_of keys must be declared in the manifest's own required/optional/variants.required, ~line 552)
- `.claude/hooks/validation/validate-handoff-fixtures.ts` — `invalid-` prefix convention
- `.claude/skills/design-create-mockup/SKILL.md` — the manifest as edited by brief-1
- The eight subroutine files in criterion 1
- `.claude/skills/dev-lens-connector/fixtures/handoffs/` — fixture shape precedent
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Eight subroutine frontmatter edits + one fixture JSON. `validateHandoffSchema(handoff, skillName, context)` returns `{valid, errors, warnings}`.

## 5. Do-not

- Do not edit the validator, the fixture scanner, `resolveEffectiveInputManifest`, or SKILL.md — the hook already supports `one_of`; the manifest merge is the designed behavior.
- Do not add `one_of` to subroutines without an `inputs` block (`build/*`, `validation/*`, `research/industry-trends`) — they inherit the skill manifest.
- Do not add a valid fixture — only the invalid one is required.
- Do not name the file without the `invalid-` prefix — the scanner derives expected-invalid from it.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Edit the eight subroutine manifests (criterion 1).
2. Write/adjust the fixture JSON (criterion 2).
3. Run the direct validation check; iterate until only `exactly_one` errors remain (criterion 3).
4. Run the fixture test file (criterion 4).
5. Run section-7 command.

Advisory: 9 files, under 25 turns.

## 7. Commands

```
: "20816b5b316de5a424eba23bb91363577a4fd98d" && AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All four criteria hold; commands pass; paste the `validateHandoffSchema` output showing only `exactly_one` errors.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
