# Implementation brief-5: variant + union + single-entry tests, generate:deps, leaf report

## 1. Goal

Close criteria 2, 3, 4, 6: variant-declared input tests, the `writing`-route union test, the single-entry assertion table for every subroutine given new frontmatter, `generate:deps`, and the leaf report. Plan D7c/d/e, D8, D9.

## 2. Acceptance criteria

1. `test-route-fixture` gains a fixture subroutine `validation/provenance-variant-input-test` (or similarly named) whose frontmatter `inputs.variants` declares a `type: path` entry required under a `when` equality on a handoff input or field; the fixture `SKILL.md` gains a route resolving it. Two tests: handoff where `when` holds → `Missing required input: <key>`; where it does not → no missing-required error for that key.
2. A multi-entry route test resolves `resolveRouteEntries('test-verify', {route: 'writing'} as ParsedPhase)` (or `route: 'writing'` override on a direct handoff) and asserts the effective manifest `required` contains the union of both subroutines' declared required keys.
3. A table-driven test iterates every subroutine file given new frontmatter by briefs 1/3/4 (list assembled from `implementation/review-tests.md` + `implementation/review-rest.md` rows where keys ≠ `none`): `resolveEffectiveInputManifest(handoff, [entry])` returns each declared key in the declared section (required/optional/variants/one_of).
4. `bun run generate:deps` runs; `git diff --stat -- .claude/workflow/skill-dependencies.yaml` shows only generated changes or nothing.
5. `implementation/report.md` in the worktree lists every reviewed subroutine with declared keys and one-line rationale (merged from the two review tables plus brief-1's file); none skipped.
6. `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` exits 0.

## 3. Read-first

- `issues/open/evidence-input-contracts/frontmatter-evidence-inputs/plan.md` (authoritative checkout)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `writeRouteFixtureSkill` :3156, `routeFixturePhase`/`routeFixtureContext` :3144, `writeParitySubroutine` :3187, `createPlaceholder` :3046
- `.claude/hooks/validation/validate-handoff-schema.ts` — `isManifestVariantActive` :679, `resolveEffectiveInputManifest` :1169
- `implementation/review-tests.md`, `implementation/review-rest.md` (worktree, from briefs 3/4)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/hooks/tests/validate-handoff-schema.test.ts`: new fixture subroutine writer + route entry in `writeRouteFixtureSkill`, variant tests, union test, single-entry table test.
- `.claude/workflow/skill-dependencies.yaml`: regenerated output only if it changes.
- `implementation/report.md` (worktree): merged review table.
- `ParsedPhase` shape for `routeFixturePhase`: `{ name, skill, checkpoint, actor, scope, parallelizable, parallel_with, route }`.

## 5. Do-not, reasons and exceptions

- Do not modify `resolveEffectiveInputManifest` or the variant resolver: locked design. Exception: none.
- Do not hand-edit `skill-dependencies.yaml`: it is generated. Exception: none.
- Do not skip a reviewed subroutine in the report table: criterion 4 requires none skipped. Exception: none.
- Do not commit `implementation/` files to the leaf branch: leaf artifacts are copied to the authoritative checkout by B; keep them uncommitted in the worktree and note them in the report. Exception: none.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Read both review tables; assemble the touched-subroutine list.
2. Add the fixture subroutine + route; write variant tests red-then-green.
3. Write the union test and the single-entry table test.
4. `bun run generate:deps`; capture the diff stat.
5. Write `implementation/report.md`.
6. Run the test file and commands below.

Advisory size: 2 code files + report, under 30 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `bun run generate:deps` then `git diff --stat -- .claude/workflow/skill-dependencies.yaml`
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Tests green with pasted output, diff stat captured, report.md complete.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
