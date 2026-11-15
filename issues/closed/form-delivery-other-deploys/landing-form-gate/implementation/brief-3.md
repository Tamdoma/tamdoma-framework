# Brief 3: `development-build-verify` phase in `advertising-landing-page` (plan D2, D4)

## 1. Goal

The `advertising-landing-page` blueprint gains the `development-build-verify` phase between `development-forms-declaration` and `development-render-verify`, copied from the website blueprints, so a landing walk compiles its CSP from `forms.yaml` before the build that ships (plan D2; design Q2=2a).

## 2. Acceptance criteria

1. Frontmatter `phases:` list: a `development-build-verify` entry sits between `development-forms-declaration` and `development-render-verify` with skill `dev-build-astro`, `checkpoint: false`, `scope: build-verify`, inputs `forms_path`, `analytics_config_path`, `font_delivery_path` at the website blueprints' paths, and `route: build-verify` — verbatim copy of the `local-business-website.md` entry.
2. Phase Index: a row `| \`development-build-verify\` | dev-build-astro | build-verify | No | No |` between the `development-forms-declaration` and `development-render-verify` rows.
3. Phase Contracts (the table exists at this base): a new row `landing-forms-build-verify-handoff` (`development-forms-declaration` → `development-build-verify`, `-`, `-`, `handoff-schema`, `hook`, `validate-handoff-schema`, `PCC-LAND-034`, `.claude/hooks/validation/validate-handoff-schema.ts`) inserted after `landing-assembly-forms-handoff`; `landing-page-render-handoff`'s produced_by changes from `development-forms-declaration` to `development-build-verify`. `PCC-LAND-034` is the next free id (plan D4).
4. Every other phase, row and section is unchanged; "Phase 6-prep: Deployment Prep" "Actions (join mode)" belongs to another leaf and is untouched.

The committed test `blueprint-phase-split.test.ts` case (g) asserts 1-3 and goes green after this change; the `validate-handoff-schema` shipped-phase sweep keeps passing.

## 3. Read-first list

- `.claude/workspaces/website/blueprints/local-business-website.md` lines ~207-215 (the entry to copy) and ~1611-1612 (the contract-row model, PCC-LBW-939).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` lines ~181-195 (`phases:`), ~378-420 (Phase Index), ~1449-1451 (contract rows).
- Commit `c2f542bcb8` (`git show c2f542bcb8 -- .claude/workspaces/website/blueprints/local-business-website.md`) is the exact precedent for this same insertion on the website blueprints.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` only. Nothing must land first; no shared test resource; concurrent units touch different files.

## 5. Do-not, reasons and exceptions

- Do not invent input paths: copy the website entries verbatim (`/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`, `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`, `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/_font-delivery.json`); the `[workspace]` and `[project]` placeholders resolve at dispatch.
- Do not add, remove or re-point any other phase or contract row: `landing-forms-build-verify-handoff` insertion and `landing-page-render-handoff` re-point are the only row changes; anything else is a mismatch.
- Do not edit test files, `phase-actor.ts`, or any skill file: out of scope.
- Do not mark the phase checkpoint or parallelizable: it copies the website shape exactly.
- Restated: verbatim copy, one file, three insertion points; anything wider returns a mismatch with evidence unless A revises the brief.

## 6. Ordered steps

1. Insert the `phases:` entry (criterion 1).
2. Insert the Phase Index row (criterion 2).
3. Insert the contract row and re-point `landing-page-render-handoff` (criterion 3).
4. `bun install --frozen-lockfile --backend=copyfile` (worktree deps), then run the targeted test commands (green evidence).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name phase-split -- bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts`
- `akrogon run-check --name handoff-schema -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`

## 8. Done-when, evidence and report

Case (g) green inside `blueprint-phase-split.test.ts` and the shipped-phase sweep green in `validate-handoff-schema.test.ts`, both kept through `akrogon run-check` citing the `check <label>: <exit> <path>` lines. Commit only this file with a message naming plan D2/D4; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
