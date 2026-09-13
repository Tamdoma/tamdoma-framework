# Brief 1: schema, parser, validator, skill routes

## 1. Goal

Land the `repairs_with` phase field end to end and add the new `routes:` keys that blueprint phases will name (plan D4, D5, D7).

## 2. Acceptance criteria

1. `blueprint.schema.yaml` phase items accept `repairs_with` (string, optional) with a one-line description naming the batch skill that repairs the gate's findings.
2. `ParsedPhase` in `phase-actor.ts` carries `repairs_with?: string`; `normalizePhase` populates it via the existing `optionalString` helper.
3. `resolveBlueprintPhase` in `validate-handoff-schema.ts` (~line 196) accepts a handoff when `candidate.skill === h.skill` OR `candidate.repairs_with === h.skill`. Keep the existing `skill-not-allowed-in-phase` error for true mismatches.
4. `write-content/SKILL.md` frontmatter `routes:` gains `prep: [prep/init-manifest, prep/extract-unit-specs]` and `finalize: [finalize/sync-manifest]`.
5. `design-create-compositions/SKILL.md` `routes:` gains `finalize: [finalize/composition-validator]`.
6. `dev-build-astro/SKILL.md` `routes:` gains `data-extraction-prep: [prep/compute-content-batch-assignments]`, `data-extraction-finalize: [finalize/content-extraction-finalize]`, `page-assembly-prep: [prep/compute-batch-assignments]`, `page-assembly-finalize: [finalize/page-assembly-finalize]`, `apply-change: [targeted/apply-change]`.
7. New file `.claude/skills/write-content/subroutines/finalize/sync-manifest.md`: frontmatter matching sibling subroutine style (name `finalize/sync-manifest`, parent_skill `write-content`, version, description, `inputs` requiring `manifest_path`), body instructing to run `bun`-free `_shared/scripts/sync-manifest.sh <manifest_path>` and report per-unit status counts. Copy the frontmatter shape from `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`.

## 3. Read-first list

- `../plan.md` decisions D4, D5, D7
- `.claude/hooks/infrastructure/phase-actor.ts` lines ~255–280 (`normalizePhase`)
- `.claude/hooks/validation/validate-handoff-schema.ts` lines ~181–215 (`resolveBlueprintPhase`)
- `.claude/schemas/blueprint.schema.yaml` phase item block (~lines 40–80)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — frontmatter pattern to copy
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` — sibling style

## 4. Change list

- `.claude/schemas/blueprint.schema.yaml` — add `repairs_with` field
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase` + `normalizePhase`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `skillMatches` filter widened
- `.claude/skills/write-content/SKILL.md` — two new routes
- `.claude/skills/write-content/subroutines/finalize/sync-manifest.md` — new file
- `.claude/skills/design-create-compositions/SKILL.md` — one new route
- `.claude/skills/dev-build-astro/SKILL.md` — five new routes

## 5. Do-not

- Do not edit any blueprint file — later briefs own those.
- Do not change `parallel-with` referential-integrity logic in `validate-yaml-frontmatter.ts`.
- Do not add `repairs_with` handling anywhere except the three files named; no new error codes.
- Do not modify `resolveRouteEntries` or `inject-context.ts`.
- Mismatch rule: if `resolveBlueprintPhase`'s scope-filtering interacts badly with the widened skill match, return a mismatch with evidence rather than restructuring it.

Reasons: scope discipline keeps the diff reviewable; the exception is a revised brief from B.

## 6. Ordered steps

1. Schema field (criterion 1).
2. `ParsedPhase` + `normalizePhase` (criterion 2). Verify with `bun run hooks:typecheck` if quick, else rely on step 5.
3. `resolveBlueprintPhase` widening (criterion 3).
4. Three SKILL.md route additions (criteria 4–6).
5. New `sync-manifest.md` subroutine (criterion 7).
6. Run the commands in section 7.

Advisory size: ~7 files, under 30 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=8e08c59d1c047aedc339a54f18e282d54d8af3cf`

You may also run `bun test ./.claude/hooks/tests/phase-actor.test.ts` and `bun test ./.claude/hooks/tests/handoff-schema-delta.test.ts` as targeted checks for the parser/validator edits.

## 8. Done-when, evidence and report

Criteria 1–7 hold; commands exit 0 (note: `contracts:verify` may already pass; if it fails on blueprint content you did not touch, report the failure verbatim — later briefs own blueprint fixes).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
